import type { Order } from './orders.types.js';

export interface OrderRepository {
  byId(id: number): Order | undefined;
  all(): Order[];
  save(order: Omit<Order, 'id'>): Order;
}
export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders: Map<number, Order>;

  constructor(orders: Order[]) {
    this.orders = new Map(orders.map((order) => [order.id, order]));
  }

  byId(id: number): Order | undefined {
    return this.orders.get(id);
  }

  all(): Order[] {
    return [...this.orders.values()];
  }
  save(order: Omit<Order, 'id'>): Order {
    const id = Math.max(0, ...this.orders.keys()) + 1;
    const saved: Order = { id, ...order };
    this.orders.set(id, saved);
    return saved;
  }
}

export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');
