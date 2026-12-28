import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../page.js';
import type { Dish } from '../dish.types.js';
import { DishDto } from './dish.dto.js';

export class PagedDishDto implements Page<Dish> {
  @ApiProperty({ type: [DishDto] })
  items!: DishDto[];

  @ApiProperty({ example: 8, description: 'Count after filtering, before paging' })
  total!: number;

  @ApiProperty({ example: 20, maximum: 50 })
  limit!: number;

  @ApiProperty({ example: 0 })
  offset!: number;
}
