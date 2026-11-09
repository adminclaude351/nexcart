import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { AuthTokens } from '@nexcart/shared';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { IsNull, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { PasswordResetToken } from './password-reset-token.entity';
import { RefreshToken } from './refresh-token.entity';
import { generateOpaqueToken, hashToken } from './token-hash';

const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshToken) private readonly refreshTokens: Repository<RefreshToken>,
    @InjectRepository(PasswordResetToken)
    private readonly resetTokens: Repository<PasswordResetToken>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.users.findOne({ where: { email } });
    if (existing) throw new ConflictException('An account with this email already exists');

    const user = await this.users.save(
      this.users.create({
        email,
        fullName: dto.fullName.trim(),
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
        role: 'customer',
      }),
    );
    return this.issueTokens(user, randomUUID());
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: dto.email.trim().toLowerCase() })
      .getOne();

    // Compare against a dummy hash when the user is missing to keep timing uniform.
    const hash =
      user?.passwordHash ?? '$2a$12$C6UzMDM.H6dfI/f/IKcEeO5Q1pZ0rYw6vNnAqjF1V7v5yT0w5bXyK';
    const ok = await bcrypt.compare(dto.password, hash);
    if (!user || !user.passwordHash || !ok)
      throw new UnauthorizedException('Invalid email or password');

    return this.issueTokens(user, randomUUID());
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const stored = await this.refreshTokens.findOne({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (!stored) throw new UnauthorizedException('Invalid refresh token');

    if (stored.revokedAt) {
      // Reuse of a rotated token: assume theft and kill the whole session family (NEX-254).
      this.logger.warn(
        `Refresh token reuse detected for user ${stored.userId}, family ${stored.familyId}`,
      );
      await this.refreshTokens.update(
        { familyId: stored.familyId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (stored.expiresAt.getTime() < Date.now())
      throw new UnauthorizedException('Refresh token expired');

    const user = await this.users.findOne({ where: { id: stored.userId } });
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    await this.refreshTokens.update({ id: stored.id }, { revokedAt: new Date() });
    return this.issueTokens(user, stored.familyId);
  }

  async logout(refreshToken: string): Promise<void> {
    const stored = await this.refreshTokens.findOne({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (stored) {
      await this.refreshTokens.update(
        { familyId: stored.familyId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
    }
  }

  /** Always resolves, so the endpoint does not reveal which emails are registered. */
  async requestPasswordReset(email: string): Promise<{ token?: string }> {
    const user = await this.users.findOne({ where: { email: email.trim().toLowerCase() } });
    if (!user) return {};

    const token = generateOpaqueToken();
    await this.resetTokens.save(
      this.resetTokens.create({
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
        usedAt: null,
      }),
    );
    // TODO(NEX-220): hand off to the notifications service instead of returning the token in dev.
    return process.env.NODE_ENV === 'production' ? {} : { token };
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const stored = await this.resetTokens.findOne({ where: { tokenHash: hashToken(token) } });
    if (!stored || stored.usedAt || stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Reset link is invalid or has expired');
    }
    await this.users.update(
      { id: stored.userId },
      { passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS) },
    );
    await this.resetTokens.update({ id: stored.id }, { usedAt: new Date() });
    // Sign out every device after a password change.
    await this.refreshTokens.update(
      { userId: stored.userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  private async issueTokens(user: User, familyId: string): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: this.config.get('jwt.accessTtl') ?? '15m',
      },
    );
    const refreshToken = generateOpaqueToken();
    const ttlDays = this.config.get<number>('jwt.refreshTtlDays') ?? 30;
    await this.refreshTokens.save(
      this.refreshTokens.create({
        userId: user.id,
        familyId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000),
        revokedAt: null,
      }),
    );
    return { accessToken, refreshToken };
  }
}
