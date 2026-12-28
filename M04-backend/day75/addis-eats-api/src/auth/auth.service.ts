import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { UsersService } from '../users/users.service.js';
import type { User } from '../users/users.types.js';
import { JWT_ISSUER, type JwtPayload } from './auth.types.js';
import type { RefreshDto } from './dto/refresh.dto.js';
import { toUserDto, type UserDto } from './dto/user.dto.js';
import type { LoginDto, RegisterDto } from './dto/credentials.dto.js';
import type { TokenPairDto } from './dto/token-pair.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<UserDto> {
    if (await this.users.findByEmail(dto.email)) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await argon2.hash(dto.password);
    const user = await this.users.create({ email: dto.email, passwordHash });
    // Explicit mapping: the stored record contains a hash that must never be
    // returned, logged, or placed in a frontend's state.
    return toUserDto(user);
  }

  async login(dto: LoginDto): Promise<TokenPairDto> {
    const user = await this.users.findByEmail(dto.email);
    // One condition and one message for both failures: no email enumeration.
    const ok = user && (await argon2.verify(user.passwordHash, dto.password));
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return this.issueTokens(user);
  }

  async refresh(dto: RefreshDto): Promise<TokenPairDto> {
    // The refresh token is verified with a different secret and never used to
    // authorise anything. An access token presented here fails at this step.
    let sub: number;
    try {
      const payload = await this.jwt.verifyAsync<{ sub: number }>(
        dto.refreshToken,
        {
          secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
          algorithms: ['HS256'],
          issuer: JWT_ISSUER,
        },
      );
      sub = payload.sub;
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.users.findById(sub);
    const ok =
      user?.refreshHash &&
      (await argon2.verify(user.refreshHash, dto.refreshToken));
    if (!ok) throw new UnauthorizedException('Invalid refresh token');
    // Rotation: storing the new hash invalidates the presented token.
    return this.issueTokens(user);
  }

  async logout(userId: number): Promise<void> {
    await this.users.setRefreshHash(userId, null);
  }

  private async issueTokens(user: User): Promise<TokenPairDto> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      // The token is a snapshot: a restaurant's kitchen travels with it so
      // ownership checks do not need a second database lookup per request.
      ...(user.restaurantId === undefined ? {} : { restaurantId: user.restaurantId }),
    };
    const ttl = this.config.get<string>('JWT_ACCESS_TTL') ?? '15m';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        // jti is the standard per-token id. Without it, a login and a refresh
        // in the same second produce byte-identical signatures: iat/exp only
        // have second precision. It also gives a future denylist a key.
        { ...payload, jti: randomUUID() },
        {
          secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
          expiresIn: ttl as never,
          issuer: JWT_ISSUER,
        },
      ),
      // Roles in a 7-day token would outlive every access token: only the
      // subject plus standard bookkeeping claims (jti, iat, exp, iss).
      this.jwt.signAsync(
        { sub: user.id, jti: randomUUID() },
        {
          secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
          expiresIn: '7d',
          issuer: JWT_ISSUER,
        },
      ),
    ]);

    // The only state in this design: a hash, so a leaked table has no live
    // credentials. Clearing it is a working logout.
    await this.users.setRefreshHash(user.id, await argon2.hash(refreshToken));
    return { accessToken, refreshToken };
  }
}
