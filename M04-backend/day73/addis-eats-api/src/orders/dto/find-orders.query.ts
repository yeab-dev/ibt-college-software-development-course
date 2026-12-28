import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { csv, type SortKey } from '../../query.js';
import {
  AREAS,
  ORDER_STATUSES,
  type Area,
  type OrderStatus,
} from '../orders.types.js';

export type OrderSort = SortKey<'id' | 'totalSantim'>;

export class FindOrdersQuery {
  @IsOptional()
  @Transform(({ value }) => csv<OrderStatus>(value))
  @IsArray()
  @ArrayMaxSize(5)
  @IsIn([...ORDER_STATUSES], { each: true })
  status?: OrderStatus[];

  @IsOptional()
  @Transform(({ value }) => csv<Area>(value))
  @IsArray()
  @ArrayMaxSize(4)
  @IsIn([...AREAS], { each: true })
  area?: Area[];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @IsIn(['id', '-id', 'totalSantim', '-totalSantim'])
  sort: OrderSort = 'id';
}
