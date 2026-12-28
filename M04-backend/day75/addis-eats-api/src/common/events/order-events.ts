import type { OrderStatus } from '../../orders/orders.types.js';
import type { Role } from '../roles.js';

export const ORDER_STATUS_EVENT = 'order.status.changed';
export const DISH_UPDATED_EVENT = 'dish.updated';

export interface OrderStatusChanged {
  orderId: number;
  from: OrderStatus;
  to: OrderStatus;
  customerId: number;
  courierId?: number;
  restaurantId: number;
  reqId?: string;
}

/** Small payload: ids and facts, never the whole order. */
export interface DishUpdated {
  dishId: number;
  restaurantId: number;
  priceSantim: number;
  available: boolean;
}
