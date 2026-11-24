import { IsIn, IsInt, IsString, Length, Min } from 'class-validator';
import { AREAS, type Area } from '../orders.types.js';

export class CreateOrderDto {
  @IsString()
  @Length(2, 80)
  customer!: string;

  @IsIn([...AREAS])
  area!: Area;

  @IsInt()
  @Min(1)
  restaurantId!: number;
}
