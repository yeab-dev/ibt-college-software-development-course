import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../page.js';
import type { Restaurant } from '../restaurant.types.js';
import { RestaurantDto } from './restaurant.dto.js';

export class PagedRestaurantDto implements Page<Restaurant> {
  @ApiProperty({ type: [RestaurantDto] })
  items!: RestaurantDto[];

  @ApiProperty({ example: 5, description: 'Count after filtering, before paging' })
  total!: number;

  @ApiProperty({ example: 20, maximum: 50 })
  limit!: number;

  @ApiProperty({ example: 0 })
  offset!: number;
}
