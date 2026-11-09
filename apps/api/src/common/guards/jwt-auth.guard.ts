import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { AuthUser } from '../decorators/current-user.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers['authorization'];

    if (isPublic) {
      // Public routes still attach the user when a valid token is sent (e.g. guest vs. logged-in cart).
      if (header?.startsWith('Bearer ')) {
        request.user = await this.verify(header.slice(7)).catch(() => undefined);
      }
      return true;
    }

    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Missing bearer token');
    try {
      request.user = await this.verify(header.slice(7));
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private async verify(token: string): Promise<AuthUser> {
    const payload = await this.jwt.verifyAsync<{
      sub: string;
      email: string;
      role: AuthUser['role'];
    }>(token, { secret: this.config.get<string>('jwt.accessSecret') });
    return { id: payload.sub, email: payload.email, role: payload.role };
  }
}
