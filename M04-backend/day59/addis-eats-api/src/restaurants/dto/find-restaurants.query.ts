import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { csv, type SortKey } from '../../query.js';
import { AREAS, type Area } from '../restaurant.types.js';

export type RestaurantField = 'id' | 'name' | 'area' | 'isOpen';
export type RestaurantSort = SortKey<'name' | 'area'>;

export class FindRestaurantsQuery {
  @IsOptional()
  @Transform(({ value }) => csv<Area>(value))
  @IsArray()
  @ArrayMaxSize(4)
  @IsIn([...AREAS], { each: true })
  area?: Area[];

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  isOpen?: boolean;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @IsIn(['name', '-name', 'area', '-area'])
  sort: RestaurantSort = 'name';

  @IsOptional()
  @Transform(({ value }) => csv<RestaurantField>(value))
  @IsArray()
  @ArrayMaxSize(4)
  @IsIn(['id', 'name', 'area', 'isOpen'], { each: true })
  fields?: RestaurantField[];
}
