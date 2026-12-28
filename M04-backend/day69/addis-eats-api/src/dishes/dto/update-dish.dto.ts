import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Length, Min } from 'class-validator';

/** No restaurantId: forbidding non-whitelisted fields stops mass assignment. */
export class UpdateDishDto {
  @ApiPropertyOptional({ example: 'Doro Wat Special' })
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @ApiPropertyOptional({ example: 38000, description: 'Whole santim' })
  @IsOptional()
  @IsInt()
  @Min(1)
  priceSantim?: number;
}
