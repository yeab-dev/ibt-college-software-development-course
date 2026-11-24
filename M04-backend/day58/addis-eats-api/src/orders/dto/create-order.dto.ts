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
import { IsSantimConstraint } from '../../common/validators/is-santim.constraint.js';
import { IsTeleBirrNumber } from '../../common/validators/is-telebirr-number.validator.js';
import { ScheduledNeedsTime } from '../../common/validators/scheduled-needs-time.constraint.js';
import { AREAS, type Area } from '../orders.types.js';
import { OrderLineDto } from './order-line.dto.js';

export class CreateOrderDto {
  @IsString()
  @Length(2, 80)
  customer!: string;

  @IsIn([...AREAS])
  area!: Area;

  @IsInt()
  restaurantId!: number;

  @IsTeleBirrNumber()
  telebirrPhone!: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  lines!: OrderLineDto[];

  @IsOptional()
  @IsBoolean()
  isScheduled?: boolean;

  // ValidateIf, not IsOptional: an absent time must still be reported when
  // isScheduled is true. @IsOptional() would skip the cross-field rule.
  @ValidateIf(
    (dto: object) => (dto as { isScheduled?: boolean }).isScheduled === true,
  )
  @Type(() => Date)
  @Validate(ScheduledNeedsTime)
  scheduledFor?: Date;

  /**
   * Declared so a client-supplied amount gets the santim message, but the
   * service ignores it and prices the order from the dishes on the server.
   */
  @IsOptional()
  @Validate(IsSantimConstraint)
  totalSantim?: number;
}
