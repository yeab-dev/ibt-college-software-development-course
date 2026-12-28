export class DishNotOnMenuError extends Error {
  public readonly restaurantId: number;
  public readonly dishId: number;

  constructor(restaurantId: number, dishId: number) {
    super(`Dish ${dishId} is not on the menu of restaurant ${restaurantId}`);
    this.name = 'DishNotOnMenuError';
    this.restaurantId = restaurantId;
    this.dishId = dishId;
  }
}
