import { AREAS, type Area } from '../restaurants/restaurant.types.js';

export { AREAS };
export type { Area };

export const ORDER_STATUSES = [
  'PENDING',
  'PREPARING',
  'ON_THE_WAY',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderLine {
  readonly dishId: number;
  readonly quantity: number;
  readonly unitPriceSantim: number;
}

export interface Order {
  readonly id: number;
  /** The account that placed it. 0 marks a legacy row with no account. */
  customerId: number;
  customer: string;
  /** The rider assigned to it, if any. */
  courierId?: number;
  area: Area;
  status: OrderStatus;
  restaurantId: number;
  telebirrPhone?: string;
  lines?: OrderLine[];
  isScheduled?: boolean;
  scheduledFor?: string;
  totalSantim: number;
}
