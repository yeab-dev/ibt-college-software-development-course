import { Injectable } from '@nestjs/common';
import { ORDER_SEED } from './orders.seed.js';
import type { Order } from './orders.types.js';

export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

export interface OrderRepository {
  all(): Order[];
  byId(id: number): Order | undefined;
  save(order: Omit<Order, 'id'>): Order;
  replace(order: Order): Order;
  remove(id: number): boolean;
}

@Injectable()
export class InMemoryOrderRepository implements OrderRepository {
  private readonly rows = new Map<number, Order>(
    ORDER_SEED.map((o) => [o.id, o]),
  );

  all(): Order[] {
    return [...this.rows.values()];
  }

  byId(id: number): Order | undefined {
    return this.rows.get(id);
  }

  save(order: Omit<Order, 'id'>): Order {
    const id = Math.max(0, ...this.rows.keys()) + 1;
    const saved: Order = { id, ...order };
    this.rows.set(id, saved);
    return saved;
  }

  replace(order: Order): Order {
    this.rows.set(order.id, order);
    return order;
  }

  remove(id: number): boolean {
    return this.rows.delete(id);
  }
}
