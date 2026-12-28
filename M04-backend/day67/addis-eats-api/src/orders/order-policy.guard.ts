import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PinoLogger } from 'nestjs-pino';
import type { RequestWithOrder } from '../common/user-context.js';
import { POLICY_KEY } from './check-policy.decorator.js';
import { OrderNotFoundError } from './order-not-found.error.js';
import { OrderPolicy, type OrderAction } from './order.policy.js';
import { OrdersService } from './orders.service.js';

/**
 * Registered third, after JwtAuthGuard and RolesGuard. One guard serves
 * every policy action: metadata says which one to ask about.
 */
@Injectable()
export class OrderPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
    private readonly logger: PinoLogger,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const action = this.reflector.getAllAndOverride<OrderAction>(POLICY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!action) return true;

    const req = context.switchToHttp().getRequest<RequestWithOrder>();
    const raw = req.params?.id;
    const id = Number(raw);
    // Guards run before pipes. Refuse a non-integer here with the same error
    // ParseIntPipe would have produced, so the HTTP contract stays unchanged.
    if (!raw || !Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('Validation failed (numeric string is expected)');
    }

    const order = this.orders.findOne(id); // a genuine miss throws 404
    req.order = order; // already loaded: the handler must not load it again

    const user = req.user;
    if (!user) throw new UnauthorizedException();
    if (this.policy.can(user, action, order)) return true;

    // The answer hides existence; the log tells the truth.
    const reason = `403: user ${user.id} attempted ${action} on order ${id}`;
    this.logger.warn(
      { userId: user.id, action, orderId: id, reason },
      reason,
    );

    // A resource the caller may see but may not act on is a real 403.
    // A resource they may not see is indistinguishable from a missing one.
    if (this.policy.can(user, 'read', order)) {
      throw new ForbiddenException('Insufficient permission for this order');
    }
    throw new OrderNotFoundError(id);
  }
}
