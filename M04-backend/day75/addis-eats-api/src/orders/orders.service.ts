import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ORDER_STATUS_EVENT, type OrderStatusChanged } from '../common/events/order-events.js';
import { PinoLogger } from 'nestjs-pino';
import type { RequestUser } from '../common/roles.js';
import { paginate, type Page } from '../page.js';
import { sortDirection } from '../query.js';
import { DishesService } from '../dishes/dishes.service.js';
import { RestaurantsService } from '../restaurants/restaurants.service.js';
import { RestaurantClosedError } from '../restaurants/restaurant-closed.error.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import type { FindOrdersQuery } from './dto/find-orders.query.js';
import type { UpdateStatusDto } from './dto/update-status.dto.js';
import { DishNotOnMenuError } from './dish-not-on-menu.error.js';
import { InvalidTransitionError } from './invalid-transition.error.js';
import { OrderNotFoundError } from './order-not-found.error.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from './orders.repository.js';
import type { Order, OrderLine, OrderStatus } from './orders.types.js';

/** The status machine. Adding a status breaks the build until it has a row. */
const ALLOWED: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['PREPARING', 'CANCELLED'],
  PREPARING: ['ON_THE_WAY', 'CANCELLED'],
  ON_THE_WAY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly repo: OrderRepository,
    @Inject(forwardRef(() => RestaurantsService))
    private readonly restaurants: RestaurantsService,
    @Inject(forwardRef(() => DishesService))
    private readonly dishes: DishesService,
    private readonly logger: PinoLogger,
    private readonly events: EventEmitter2,
  ) {}

  private page(rows: Order[], query: FindOrdersQuery): Page<Order> {
    let filtered = rows;
    if (query.status?.length) {
      const statuses = query.status;
      filtered = filtered.filter((o) => statuses.includes(o.status));
    }
    if (query.area?.length) {
      const areas = query.area;
      filtered = filtered.filter((o) => areas.includes(o.area));
    }

    const { key, direction } = sortDirection(query.sort);
    const sorted = [...filtered].sort((a, b) => direction * (a[key] - b[key]));
    return paginate(sorted, query.limit, query.offset);
  }

  /**
   * A guard protects /orders/:id; it cannot see a collection. The same
   * ownership rules are applied here, before paging and counting, so the
   * `total` a caller sees is also scoped to what they may see.
   */
  private visible(rows: Order[], user?: RequestUser): Order[] {
    if (!user) return rows; // direct internal callers (jobs) pass no user
    if (user.roles.includes('staff')) return rows;
    return rows.filter(
      (order) =>
        order.customerId === user.id ||
        order.courierId === user.id ||
        (user.restaurantId !== undefined &&
          order.restaurantId === user.restaurantId),
    );
  }

  findAll(query: FindOrdersQuery, user?: RequestUser): Page<Order> {
    return this.page(this.visible(this.repo.all(), user), query);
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

  create(dto: CreateOrderDto, user: RequestUser): Order {
    // 1 - existence first: a missing restaurant outranks everything else.
    const restaurant = this.restaurants.findOne(dto.restaurantId);
    // 2 - state of the thing we found.
    if (!restaurant.isOpen) throw new RestaurantClosedError(restaurant.id);
    // 3 - relationships between them.
    const dishes = this.dishes.findByIds(dto.lines.map((line) => line.dishId));
    const byId = new Map(dishes.map((dish) => [dish.id, dish]));
    for (const line of dto.lines) {
      const dish = byId.get(line.dishId);
      if (!dish || dish.restaurantId !== restaurant.id) {
        throw new DishNotOnMenuError(restaurant.id, line.dishId);
      }
    }
    // 4 - only now compute and write. The client never prices its own order.
    const lines: OrderLine[] = dto.lines.map((line) => {
      const dish = byId.get(line.dishId);
      if (!dish) throw new DishNotOnMenuError(restaurant.id, line.dishId);
      return {
        dishId: line.dishId,
        quantity: line.quantity,
        unitPriceSantim: dish.priceSantim,
      };
    });
    const totalSantim = lines.reduce(
      (sum, line) => sum + line.unitPriceSantim * line.quantity,
      0,
    );

    const order = this.repo.save({
      // Ownership comes from the verified token, never from the request body.
      customerId: user.id,
      customer: dto.customer,
      area: restaurant.area,
      status: 'PENDING',
      restaurantId: restaurant.id,
      telebirrPhone: dto.telebirrPhone,
      lines,
      isScheduled: dto.isScheduled,
      scheduledFor: dto.scheduledFor?.toISOString(),
      totalSantim,
    });

    // Fields, not sentences. The request id is in AsyncLocalStorage, so no
    // method signature has to know about HTTP. Never log telebirrPhone here.
    this.logger.info(
      {
        orderId: order.id,
        area: order.area,
        restaurantId: order.restaurantId,
        totalSantim,
      },
      'order created',
    );
    this.emitStatus({ orderId: order.id, from: 'PENDING', to: 'PENDING', customerId: order.customerId, courierId: order.courierId, restaurantId: order.restaurantId });
    return order;
  }

  private emitStatus(e: OrderStatusChanged): void {
    this.events.emit(ORDER_STATUS_EVENT, e);
  }

  updateStatusLoaded(order: Order, dto: UpdateStatusDto): Order {
    if (!ALLOWED[order.status].includes(dto.status)) {
      throw new InvalidTransitionError(order.status, dto.status);
    }
    const from = order.status;
    const updated = this.repo.replace({ ...order, status: dto.status });
    this.emitStatus({
      orderId: updated.id, from, to: updated.status,
      customerId: updated.customerId, courierId: updated.courierId,
      restaurantId: updated.restaurantId,
    });
    return updated;
  }

  updateStatus(id: number, dto: UpdateStatusDto): Order {
    return this.updateStatusLoaded(this.findOne(id), dto);
  }

  /** DELETE is idempotent: a second call is still 204. */
  remove(id: number): void {
    const order = this.findOne(id);
    this.repo.remove(id);
    this.emitStatus({
      orderId: order.id, from: order.status, to: 'CANCELLED',
      customerId: order.customerId, courierId: order.courierId,
      restaurantId: order.restaurantId,
    });
  }
}
