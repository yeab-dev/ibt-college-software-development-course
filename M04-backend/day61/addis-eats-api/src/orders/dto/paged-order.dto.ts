import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../page.js';
import type { Order } from '../orders.types.js';
import { OrderDto } from './order.dto.js';

export class PagedOrderDto implements Page<Order> {
  @ApiProperty({ type: [OrderDto] })
  items!: OrderDto[];

  @ApiProperty({ example: 14, description: 'Count after filtering, before paging' })
  total!: number;

  @ApiProperty({ example: 20, maximum: 50 })
  limit!: number;

  @ApiProperty({ example: 0 })
  offset!: number;
}
