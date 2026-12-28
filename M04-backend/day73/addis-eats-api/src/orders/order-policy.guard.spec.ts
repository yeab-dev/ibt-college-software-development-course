import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PinoLogger } from 'nestjs-pino';
import type { RequestUser } from '../common/roles.js';
import type { RequestWithOrder } from '../common/user-context.js';
import { OrderNotFoundError } from './order-not-found.error.js';
import { OrderPolicy } from './order.policy.js';
import { OrderPolicyGuard } from './order-policy.guard.js';
import type { Order } from './orders.types.js';

const order: Order = {
  id: 1,
  customerId: 1,
  customer: 'Almaz',
  area: 'Bole',
  status: 'ON_THE_WAY',
  restaurantId: 1,
  totalSantim: 35000,
};

const almaz: RequestUser = {
  id: 1,
  email: 'almaz@example.com',
  roles: ['customer'],
};
const staff: RequestUser = {
  id: 5,
  email: 'staff@example.com',
  roles: ['staff'],
};

function setup(action: string | undefined, user: RequestUser, id = '1') {
  const req = { params: { id }, user } as RequestWithOrder;
  const ctx = {
    getHandler: () => () => undefined,
    getClass: () => class TestController {},
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  const reflector = {
    getAllAndOverride: () => action,
  } as unknown as Reflector;
  const orders = {
    findOne: (value: number) => {
      if (value !== 1) throw new OrderNotFoundError(value);
      return order;
    },
  };
  const logger = { warn: () => undefined } as unknown as PinoLogger;
  const guard = new OrderPolicyGuard(
    reflector,
    orders as never,
    new OrderPolicy(),
    logger,
  );
  return { guard, ctx, req };
}

describe('OrderPolicyGuard', () => {
  it('ignores handlers with no policy metadata', async () => {
    const { guard, ctx } = setup(undefined, almaz);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('stashes the order for the handler and lets staff through', async () => {
    const { guard, ctx, req } = setup('cancel', staff);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.order).toBe(order);
  });

  it('answers the same 404 for a stranger and a genuine miss', async () => {
    const stranger = { ...almaz, id: 2 };
    const hidden = setup('read', stranger);
    const missing = setup('read', stranger, '9999');
    await expect(hidden.guard.canActivate(hidden.ctx)).rejects.toThrow(
      OrderNotFoundError,
    );
    await expect(missing.guard.canActivate(missing.ctx)).rejects.toThrow(
      OrderNotFoundError,
    );
    await expect(hidden.guard.canActivate(hidden.ctx)).rejects.toThrow(
      'Order not found',
    );
    await expect(missing.guard.canActivate(missing.ctx)).rejects.toThrow(
      'Order not found',
    );
  });

  it('answers 403 when a visible order may not be acted on', async () => {
    const { guard, ctx } = setup('cancel', almaz); // ON_THE_WAY, not PENDING
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('answers 400 for a non-integer id before the pipes run', async () => {
    const { guard, ctx } = setup('read', almaz, 'abc');
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
