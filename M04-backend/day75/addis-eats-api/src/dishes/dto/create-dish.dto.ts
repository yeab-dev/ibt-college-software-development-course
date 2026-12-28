import { IsString, Length, IsInt, Min } from 'class-validator';

export class CreateDishDto {
  /** Existing restaurant id. @example 1 */
  @IsInt()
  @Min(1)
  restaurantId!: number;

  /** Menu name. @example Injera Firfir */
  @IsString()
  @Length(2, 80)
  name!: string;

  /** Whole santim, not birr: 18000 is ETB 180.00. @example 18000 */
  @IsInt()
  @Min(1)
  priceSantim!: number;
}
