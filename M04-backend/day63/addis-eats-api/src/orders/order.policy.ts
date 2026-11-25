import { Injectable } from '@nestjs/common';
import type { RequestUser } from '../common/roles.js';
import type { Order } from './orders.types.js';

/** Slide 16's actions. Adding one breaks the compiler until it has a rule. */
export type OrderAction = 'read' | 'cancel' | 'updateStatus';

/**
 * A policy is a pure function of user, resource and action. It answers a
 * question and throws nothing, so a guard, a service or a unit test can all
 * call it. The HTTP status is the guard's decision, not this one's.
 */
@Injectable()
export class OrderPolicy {
  can(user: RequestUser, action: OrderAction, order: Order): boolean {
    // Say the bypass once, at the top, rather than OR-ing it into five cases.
    if (user.roles.includes('staff')) return true;

    switch (action) {
      case 'read':
        return (
          order.customerId === user.id ||
          order.courierId === user.id ||
          (user.restaurantId !== undefined &&
            order.restaurantId === user.restaurantId)
        );

      case 'cancel':
        return order.customerId === user.id && order.status === 'PENDING';

      case 'updateStatus':
        return (
          order.courierId === user.id &&
          (order.status === 'PREPARING' || order.status === 'ON_THE_WAY')
        );

      default: {
        // Day 53's exhaustiveness, protecting an authorisation decision:
        // add "refund" to OrderAction and this line stops compiling.
        const unreachable: never = action;
        return unreachable;
      }
    }
  }
}
