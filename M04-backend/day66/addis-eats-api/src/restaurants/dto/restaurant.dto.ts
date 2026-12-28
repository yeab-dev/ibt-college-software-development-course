import { ApiProperty } from '@nestjs/swagger';
import { AREAS, type Area, type Restaurant } from '../restaurant.types.js';

export class RestaurantDto implements Restaurant {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Yod Abyssinia' })
  name!: string;

  @ApiProperty({ enum: AREAS, example: 'Bole' })
  area!: Area;

  @ApiProperty({ example: true, description: 'Closed kitchens stay in the list' })
  isOpen!: boolean;
}
