import { IsIn } from 'class-validator';
import { ORDER_STATUSES, type OrderStatus } from '../orders.types.js';

export class UpdateStatusDto {
  @IsIn([...ORDER_STATUSES])
  status!: OrderStatus;
}
