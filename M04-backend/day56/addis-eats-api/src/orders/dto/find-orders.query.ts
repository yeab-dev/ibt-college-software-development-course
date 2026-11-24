import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  AREAS,
  ORDER_STATUSES,
  type Area,
  type OrderStatus,
} from '../orders.types.js';

export class FindOrdersQuery {
  @IsOptional()
  @IsIn([...ORDER_STATUSES])
  status?: OrderStatus;

  @IsOptional()
  @IsIn([...AREAS])
  area?: Area;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @IsOptional()
  @IsIn(['id', 'totalSantim'])
  sort: 'id' | 'totalSantim' = 'id';
}
