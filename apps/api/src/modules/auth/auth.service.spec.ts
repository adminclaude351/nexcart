import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { hashToken } from './token-hash';

function repoMock() {
  return {
    findOne: jest.fn(),
    save: jest.fn(async (x) => ({ id: 'user-1', ...x })),
    create: jest.fn((x) => x),
    update: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
}

describe('AuthService', () => {
  let users: ReturnType<typeof repoMock>;
  let refreshTokens: ReturnType<typeof repoMock>;
  let resetTokens: ReturnType<typeof repoMock>;
  let service: AuthService;

  beforeEach(() => {
    users = repoMock();
    refreshTokens = repoMock();
    resetTokens = repoMock();
    const config = new ConfigService({
      jwt: { accessSecret: 'a', refreshSecret: 'r', accessTtl: '15m', refreshTtlDays: 30 },
    });
    service = new AuthService(
      users as never,
      refreshTokens as never,
      resetTokens as never,
      new JwtService({}),
      config,
    );
  });

  it('registers a user with a bcrypt hash and lower-cased email', async () => {
    users.findOne.mockResolvedValue(null);
    const tokens = await service.register({
      email: 'Neha@Example.com',
      password: 'secret123',
      fullName: 'Neha',
    });

    const saved = users.save.mock.calls[0][0];
    expect(saved.email).toBe('neha@example.com');
    expect(await bcrypt.compare('secret123', saved.passwordHash)).toBe(true);
    expect(tokens.accessToken).toBeDefined();
    expect(tokens.refreshToken).toHaveLength(64);
  });

  it('rejects duplicate registrations', async () => {
    users.findOne.mockResolvedValue({ id: 'existing' });
    await expect(
      service.register({ email: 'a@b.com', password: 'secret123', fullName: 'A' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects a wrong password', async () => {
    const hash = await bcrypt.hash('right-pass1', 4);
    users.createQueryBuilder.mockReturnValue({
      addSelect: () => ({
        where: () => ({ getOne: async () => ({ id: 'u', passwordHash: hash }) }),
      }),
    });
    await expect(
      service.login({ email: 'a@b.com', password: 'wrong-pass1' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  describe('refresh (NEX-254)', () => {
    it('rotates the token and keeps the family', async () => {
      refreshTokens.findOne.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-1',
        familyId: 'fam-1',
        tokenHash: hashToken('old'),
        revokedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
      });
      users.findOne.mockResolvedValue({ id: 'user-1', email: 'a@b.com', role: 'customer' });

      const tokens = await service.refresh('old');

      expect(refreshTokens.update).toHaveBeenCalledWith(
        { id: 'rt-1' },
        { revokedAt: expect.any(Date) },
      );
      expect(refreshTokens.save.mock.calls[0][0].familyId).toBe('fam-1');
      expect(tokens.refreshToken).not.toBe('old');
    });

    it('revokes the whole family when a rotated token is reused', async () => {
      refreshTokens.findOne.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-1',
        familyId: 'fam-1',
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
      });

      await expect(service.refresh('stolen')).rejects.toBeInstanceOf(UnauthorizedException);
      expect(refreshTokens.update).toHaveBeenCalledWith(
        expect.objectContaining({ familyId: 'fam-1' }),
        { revokedAt: expect.any(Date) },
      );
    });
  });
});
