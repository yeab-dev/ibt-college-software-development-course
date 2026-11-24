import { Inject, Injectable } from '@nestjs/common';
import type { Area, Order } from './orders.types.js';
import { ORDER_REPOSITORY, type OrderRepository } from './orders.repository.js';
import { OrderNotFoundError } from './orders.errors.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { RestaurantsService } from '../restaurants/restaurants.service.js';

@Injectable()
export class OrdersService {
  private readonly cache = new Map<number, Order>();

  constructor(
    @Inject(ORDER_REPOSITORY) private readonly repository: OrderRepository,
    private readonly restaurants: RestaurantsService,
  ) {}
  findAll(area?: Area): Order[] {
    const orders = this.repository.all();
    return area ? orders.filter((order) => order.area === area) : orders;
  }

  find(id: number): Order {
    const cachedOrder = this.cache.get(id);

    if (cachedOrder) {
      return cachedOrder;
    }

    const order = this.repository.byId(id);

    if (!order) {
      throw new OrderNotFoundError(id);
    }

    this.cache.set(id, order);

    return order;
  }
  create(dto: CreateOrderDto): Order {
    return this.repository.save({
      customerName: dto.customerName,
      area: dto.area,
      totalSantim: dto.totalSantim,
      telebirrPhone: dto.telebirrPhone,
      status: 'PENDING',
      dishes: [],
    });
  }

  feesByArea(): Record<Area, number> {
    const fees: Record<Area, number> = {
      Bole: 0,
      Kazanchis: 0,
      Piassa: 0,
      Megenagna: 0,
    };

    for (const order of this.repository.all()) {
      if (order.status === 'CANCELLED') {
        continue;
      }

      const total = order.dishes.reduce(
        (sum, dish) => sum + dish.priceSantim,
        0,
      );

      const fee = total >= 50000 ? 0 : order.area === 'Bole' ? 4000 : 6000;

      fees[order.area] += fee;
    }

    return fees;
  }

  summarise<K extends keyof Order>(key: K): Order[K][] {
    return this.repository.all().map((order) => order[key]);
  }
}
