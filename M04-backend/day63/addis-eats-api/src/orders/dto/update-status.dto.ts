import { IsIn } from 'class-validator';
import { ORDER_STATUSES, type OrderStatus } from '../orders.types.js';

export class UpdateStatusDto {
  /**
   * Only states reachable from the order's current status are accepted;
   * a well-formed but illegal move is 409. @example PREPARING
   */
  @IsIn([...ORDER_STATUSES])
  status!: OrderStatus;
}
