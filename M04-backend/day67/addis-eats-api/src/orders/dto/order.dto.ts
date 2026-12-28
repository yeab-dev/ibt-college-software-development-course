import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AREAS, ORDER_STATUSES, type Area, type OrderStatus } from '../orders.types.js';

export class OrderLineDtoResponse {
  @ApiProperty({ example: 1 })
  dishId!: number;

  @ApiProperty({ example: 2 })
  quantity!: number;

  @ApiProperty({
    example: 35000,
    description: 'Price captured from the dish at order time, in santim',
  })
  unitPriceSantim!: number;
}

export class OrderDto {
  @ApiProperty({ example: 15 })
  id!: number;

  @ApiProperty({ example: 1, description: 'Account that placed the order' })
  customerId!: number;

  @ApiPropertyOptional({ example: 3, description: 'Assigned rider, if any' })
  courierId?: number;

  @ApiProperty({ example: 'Almaz' })
  customer!: string;

  @ApiProperty({ enum: AREAS, example: 'Bole' })
  area!: Area;

  @ApiProperty({ enum: ORDER_STATUSES, example: 'PENDING' })
  status!: OrderStatus;

  @ApiProperty({ example: 1 })
  restaurantId!: number;

  @ApiPropertyOptional({
    example: '0912345678',
    description: 'TeleBirr number; redacted from logs',
  })
  telebirrPhone?: string;

  @ApiPropertyOptional({ type: [OrderLineDtoResponse] })
  lines?: OrderLineDtoResponse[];

  @ApiPropertyOptional({ example: false })
  isScheduled?: boolean;

  @ApiPropertyOptional({ example: '2030-01-01T00:00:00.000Z' })
  scheduledFor?: string;

  @ApiProperty({
    example: 70000,
    description: 'Computed by the server from the lines; a client value is ignored',
  })
  totalSantim!: number;
}
