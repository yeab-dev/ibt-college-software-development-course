import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Socket } from 'socket.io';
import type { RequestUser } from '../roles.js';
import { JWT_ISSUER } from '../../auth/auth.types.js';

@Injectable()
export class WsAuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Handshake token, not a query string the browser logs. */
  async authenticate(client: Socket): Promise<RequestUser> {
    const raw =
      (client.handshake.auth?.token as string | undefined) ??
      (client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '') as string | undefined);
    if (!raw) throw new Error('missing handshake token');
    const payload = await this.jwt.verifyAsync<{
      sub: number; email: string; roles: RequestUser['roles']; restaurantId?: number;
    }>(raw, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
    });
    return {
      id: payload.sub,
      email: payload.email,
      roles: payload.roles,
      ...(payload.restaurantId !== undefined ? { restaurantId: payload.restaurantId } : {}),
    };
  }
}
