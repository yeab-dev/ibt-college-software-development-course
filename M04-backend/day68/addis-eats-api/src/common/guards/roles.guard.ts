import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import type { Role } from '../roles.js';
import type { RequestWithUser } from '../user-context.js';

/** Stage 2, registered after JwtAuthGuard. Reads metadata, not raw headers. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Handler first, class second: a method-level @Roles overrides a
    // controller-level one. Swapping these would make exceptions impossible.
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const held = req.user?.roles ?? [];
    if (required.some((role) => held.includes(role))) return true;

    throw new ForbiddenException(`Requires one of: ${required.join(', ')}`);
  }
}
