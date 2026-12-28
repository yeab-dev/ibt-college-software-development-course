import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Validate,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsSantimConstraint } from '../../common/validators/is-santim.constraint.js';
import { IsTeleBirrNumber } from '../../common/validators/is-telebirr-number.validator.js';
import { ScheduledNeedsTime } from '../../common/validators/scheduled-needs-time.constraint.js';
import { AREAS, type Area } from '../orders.types.js';
import { OrderLineDto } from './order-line.dto.js';

export class CreateOrderDto {
  /** Customer's full name as they gave it. @example Almaz */
  @IsString()
  @Length(2, 80)
  customer!: string;

  /** One of the four Addis Ababa delivery areas. @example Bole */
  @IsIn([...AREAS])
  area!: Area;

  /** Kitchen to order from. @example 1 */
  @IsInt()
  restaurantId!: number;

  /**
   * TeleBirr number: 09xxxxxxxx or +2519xxxxxxxx. Redacted from logs.
   * @example 0912345678
   */
  @IsTeleBirrNumber()
  telebirrPhone!: string;

  /** At least one dish from this restaurant's menu, at most ten lines. */
  @ApiProperty({ type: [OrderLineDto], minItems: 1, maxItems: 10 })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  lines!: OrderLineDto[];

  /** Set true only when a future scheduledFor is supplied. @example false */
  @IsOptional()
  @IsBoolean()
  isScheduled?: boolean;

  /** Required and in the future when isScheduled is true. @example 2030-01-01T00:00:00.000Z */
  @ValidateIf(
    (dto: object) => (dto as { isScheduled?: boolean }).isScheduled === true,
  )
  @Type(() => Date)
  @Validate(ScheduledNeedsTime)
  scheduledFor?: Date;

  /**
   * Whole santim. The server recomputes this from the lines and ignores the
   * value you send; it is validated only so a wrong amount gets a clear 400.
   * @example 70000
   */
  @IsOptional()
  @Validate(IsSantimConstraint)
  totalSantim?: number;
}
