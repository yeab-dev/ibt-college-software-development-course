export class OrderNotFoundError extends Error {
  public readonly orderId: number;

  constructor(orderId: number) {
    super(`Order ${orderId} was not found`);
    this.name = 'OrderNotFoundError';
    this.orderId = orderId;
  }
}
