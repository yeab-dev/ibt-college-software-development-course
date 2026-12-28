import { IsString, Length, IsIn, IsBoolean, IsOptional } from 'class-validator';
import { AREAS, type Area } from '../restaurant.types.js';

export class CreateRestaurantDto {
  /** Display name. @example Sishu */
  @IsString()
  @Length(2, 80)
  name!: string;

  /** Delivery area. @example Kazanchis */
  @IsIn([...AREAS])
  area!: Area;

  /** Defaults to true. @example true */
  @IsBoolean()
  @IsOptional()
  isOpen?: boolean;
}
