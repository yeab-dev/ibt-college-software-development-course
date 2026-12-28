export class RestaurantClosedError extends Error {
  public readonly restaurantId: number;

  constructor(restaurantId: number) {
    super(`Restaurant ${restaurantId} is closed`);
    this.name = 'RestaurantClosedError';
    this.restaurantId = restaurantId;
  }
}
