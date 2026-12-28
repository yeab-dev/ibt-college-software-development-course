import type { Role } from '../common/roles.js';

/** The part of the access token a caller may read. Never put a hash in it. */
export interface JwtPayload {
  sub: number;
  email: string;
  roles: Role[];
  restaurantId?: number;
  jti?: string;
  iat?: number;
  exp?: number;
}

export const JWT_ISSUER = 'addis-eats';
