import type { Request } from 'express';
import type { RequestUser } from './roles.js';
import type { Order } from '../orders/orders.types.js';

/** Express's Request does not know about `user`; JwtStrategy.validate() supplies it. */
export interface RequestWithUser extends Request {
  user?: RequestUser;
}

/** The policy guard has already loaded this order: handlers must not load it twice. */
export interface RequestWithOrder extends RequestWithUser {
  order?: Order;
}
