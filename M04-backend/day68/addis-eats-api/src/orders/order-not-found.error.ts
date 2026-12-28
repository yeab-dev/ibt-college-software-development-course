/**
 * One message for a genuine miss and for a resource the caller may not see.
 * The id stays on the object for the server-side log; it is never returned.
 */
export class OrderNotFoundError extends Error {
  public readonly orderId: number;

  constructor(orderId: number) {
    super('Order not found');
    this.name = 'OrderNotFoundError';
    this.orderId = orderId;
  }
}
