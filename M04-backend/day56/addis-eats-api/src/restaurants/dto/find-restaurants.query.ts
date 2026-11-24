import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { AREAS, type Area } from '../restaurant.types.js';

export class FindRestaurantsQuery {
  @IsOptional()
  @IsIn([...AREAS])
  area?: Area;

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

  @IsOptional()
  @IsIn(['name', 'area'])
  sort: 'name' | 'area' = 'name';
}
