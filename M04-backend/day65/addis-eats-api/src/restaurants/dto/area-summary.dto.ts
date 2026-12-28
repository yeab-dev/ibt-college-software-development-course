import { ApiProperty } from '@nestjs/swagger';
import { AREAS, type Area } from '../restaurant.types.js';

export class AreaSummaryDto {
  @ApiProperty({ enum: AREAS, example: 'Bole', description: 'Normalised input' })
  area!: Area;

  @ApiProperty({ example: 2 })
  total!: number;

  @ApiProperty({ type: 'array', items: { type: 'object' } })
  restaurants!: Array<{ id: number; name: string }>;
}
