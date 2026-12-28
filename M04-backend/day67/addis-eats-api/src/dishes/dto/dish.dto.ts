import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Dish } from '../dish.types.js';

export class DishDto implements Dish {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 1, description: 'Owning restaurant id' })
  restaurantId!: number;

  @ApiProperty({ example: 'Doro Wat' })
  name!: string;

  @ApiProperty({
    example: 35000,
    description: 'Whole santim. 35000 is ETB 350.00.',
  })
  priceSantim!: number;

  @ApiPropertyOptional({ example: '/uploads/dishes/id.webp' })
  imageUrl?: string;

  @ApiPropertyOptional({ example: '/uploads/dishes/id-thumb.webp' })
  thumbUrl?: string;
}
