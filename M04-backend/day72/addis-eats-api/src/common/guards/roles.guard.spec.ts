import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import type { Role } from '../roles.js';
import { RolesGuard } from './roles.guard.js';

function contextFor(userRoles: Role[]): {
  ctx: ExecutionContext;
  handler: () => void;
  controller: new () => object;
} {
  const handler = () => undefined;
  class TestController {}
  const ctx = {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => ({ user: { roles: userRoles } }) }),
  } as unknown as ExecutionContext;
  return { ctx, handler, controller: TestController };
}

describe('RolesGuard', () => {
  it('lets an unannotated route through', () => {
    const reflector = { getAllAndOverride: () => undefined } as unknown as Reflector;
    const { ctx } = contextFor([]);
    expect(new RolesGuard(reflector).canActivate(ctx)).toBe(true);
  });

  it('allows a caller holding the required role', () => {
    const reflector = { getAllAndOverride: () => ['staff'] } as unknown as Reflector;
    const { ctx } = contextFor(['staff', 'customer']);
    expect(new RolesGuard(reflector).canActivate(ctx)).toBe(true);
  });

  it('refuses a non-staff caller with 403', () => {
    const reflector = { getAllAndOverride: () => ['staff'] } as unknown as Reflector;
    const { ctx } = contextFor(['customer']);
    expect(() => new RolesGuard(reflector).canActivate(ctx)).toThrow(
      ForbiddenException,
    );
  });

  it('looks at the handler before the class', () => {
    const getAllAndOverride = vi.fn(() => ['staff']);
    const reflector = { getAllAndOverride } as unknown as Reflector;
    const { ctx, handler, controller } = contextFor(['staff']);
    new RolesGuard(reflector).canActivate(ctx);
    expect(getAllAndOverride).toHaveBeenCalledWith(ROLES_KEY, [
      handler,
      controller,
    ]);
  });
});
