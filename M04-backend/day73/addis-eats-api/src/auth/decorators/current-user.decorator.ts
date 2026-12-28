import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestWithUser } from '../../common/user-context.js';
import type { RequestUser } from '../../common/roles.js';

/** The verified identity put on the request by JwtStrategy. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestUser =>
    ctx.switchToHttp().getRequest<RequestWithUser>().user as RequestUser,
);
