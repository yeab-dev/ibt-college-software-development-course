export class RestaurantNotFoundError extends Error {
  public readonly restaurantId: number;

  constructor(restaurantId: number) {
    super(`Restaurant ${restaurantId} was not found`);
    this.name = 'RestaurantNotFoundError';
    this.restaurantId = restaurantId;
  }
}
