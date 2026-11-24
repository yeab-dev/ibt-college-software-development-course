import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';
import { ROLES, type Role } from '../roles.js';
import type { RequestWithUser } from '../user-context.js';

/**
 * TEMPORARY SCAFFOLDING — deleted on Day 61, when JwtAuthGuard puts a real
 * user on the request. Until then, `x-user-roles: staff` lets us exercise
 * RolesGuard without a login flow. It is middleware only because the guard
 * needs `req.user` to exist before routing decisions are made; it does no
 * authenticating of its own and must never be used in production.
 */
@Injectable()
export class DevUserMiddleware implements NestMiddleware {
  use(req: RequestWithUser, _res: Response, next: NextFunction): void {
    const header = req.headers['x-user-roles'];
    const raw = Array.isArray(header) ? header.join(',') : header ?? '';
    req.user = {
      roles: raw
        .split(',')
        .map((role) => role.trim().toLowerCase())
        .filter((role): role is Role => ROLES.includes(role as Role)),
    };
    next();
  }
}
