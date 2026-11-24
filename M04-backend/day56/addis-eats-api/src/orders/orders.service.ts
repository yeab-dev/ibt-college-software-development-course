import { Inject, Injectable } from '@nestjs/common';
import { paginate, type Page } from '../page.js';
import { OrderNotFoundError } from './order-not-found.error.js';
import type { FindOrdersQuery } from './dto/find-orders.query.js';
import type { UpdateStatusDto } from './dto/update-status.dto.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from './orders.repository.js';
import type { Order } from './orders.types.js';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly repo: OrderRepository,
  ) {}

  private page(rows: Order[], query: FindOrdersQuery): Page<Order> {
    let filtered = rows;
    if (query.status) filtered = filtered.filter((o) => o.status === query.status);
    if (query.area) filtered = filtered.filter((o) => o.area === query.area);

    const sorted = [...filtered].sort((a, b) =>
      query.sort === 'totalSantim'
        ? a.totalSantim - b.totalSantim
        : a.id - b.id,
    );
    return paginate(sorted, query.limit, query.offset);
  }

  findAll(query: FindOrdersQuery): Page<Order> {
    return this.page(this.repo.all(), query);
  }

  findPending(query: FindOrdersQuery): Page<Order> {
    return this.page(
      this.repo.all().filter((o) => o.status === 'PENDING'),
      query,
    );
  }

  findByRestaurant(
    restaurantId: number,
    query: FindOrdersQuery,
  ): Page<Order> {
    return this.page(
      this.repo.all().filter((o) => o.restaurantId === restaurantId),
      query,
    );
  }

  findOne(id: number): Order {
    const order = this.repo.byId(id);
    if (!order) throw new OrderNotFoundError(id);
    return order;
  }

  create(order: Omit<Order, 'id'>): Order {
    return this.repo.save(order);
  }

  updateStatus(id: number, dto: UpdateStatusDto): Order {
    const order = this.findOne(id);
    return this.repo.replace({ ...order, status: dto.status });
  }

  remove(id: number): void {
    if (!this.repo.remove(id)) throw new OrderNotFoundError(id);
  }
}
