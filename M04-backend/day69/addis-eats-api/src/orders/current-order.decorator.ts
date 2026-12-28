import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestWithOrder } from '../common/user-context.js';
import type { Order } from './orders.types.js';

/** Hands the handler the row the policy guard already loaded. */
export const CurrentOrder = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Order =>
    ctx.switchToHttp().getRequest<RequestWithOrder>().order as Order,
);
