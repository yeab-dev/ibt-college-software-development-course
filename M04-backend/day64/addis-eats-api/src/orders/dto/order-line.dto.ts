import { IsInt, IsPositive, Max, Min } from 'class-validator';

export class OrderLineDto {
  /** Dish id from GET /dishes. It must belong to the chosen restaurant. @example 1 */
  @IsInt()
  @IsPositive()
  dishId!: number;

  /** How many portions. @example 2 */
  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;
}
