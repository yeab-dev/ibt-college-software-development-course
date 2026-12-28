import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DISH_UPDATED_EVENT, type DishUpdated } from '../common/events/order-events.js';
import { paginate, type Page } from '../page.js';
import { RestaurantsService } from '../restaurants/restaurants.service.js';
import { CreateDishDto } from './dto/create-dish.dto.js';
import type { FindDishesQuery } from './dto/find-dishes.query.js';
import { DishNotFoundError } from './dish-not-found.error.js';
import type { Dish } from './dish.types.js';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from './dishes.repository.js';

@Injectable()
export class DishesService {
  constructor(
    @Inject(DISH_REPOSITORY) private readonly repo: DishRepository,
    @Inject(forwardRef(() => RestaurantsService))
    private readonly restaurants: RestaurantsService,
    private readonly events: EventEmitter2,
  ) {}

  private page(rows: Dish[], query: FindDishesQuery): Page<Dish> {
    const sorted = [...rows].sort((a, b) => a.id - b.id);
    return paginate(sorted, query.limit, query.offset);
  }

  findAll(query: FindDishesQuery): Page<Dish> {
    let rows = this.repo.all();
    if (query.restaurantId) {
      rows = rows.filter((d) => d.restaurantId === query.restaurantId);
    }
    return this.page(rows, query);
  }

  findByRestaurant(restaurantId: number, query: FindDishesQuery): Page<Dish> {
    return this.page(
      this.repo.all().filter((d) => d.restaurantId === restaurantId),
      query,
    );
  }

  findOne(id: number): Dish {
    const dish = this.repo.byId(id);
    if (!dish) throw new DishNotFoundError(id);
    return dish;
  }

  /** Existence check for order lines: a missing dish is a 404. */
  findByIds(ids: readonly number[]): Dish[] {
    return ids.map((id) => this.findOne(id));
  }

  update(id: number, dto: { name?: string; priceSantim?: number }): Dish {
    const existing = this.findOne(id);
    const updated = this.repo.save({
      ...existing,
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.priceSantim !== undefined ? { priceSantim: dto.priceSantim } : {}),
    });
    const payload: DishUpdated = {
      dishId: updated.id, restaurantId: updated.restaurantId,
      priceSantim: updated.priceSantim, available: true,
    };
    this.events.emit(DISH_UPDATED_EVENT, payload);
    return updated;
  }

  setImage(id: number, imageUrl: string, thumbUrl: string, imageKey: string, thumbKey: string): Dish {
    const existing = this.findOne(id);
    return this.repo.save({ ...existing, imageUrl, thumbUrl, imageKey, thumbKey });
  }

  create(dto: CreateDishDto): Dish {
    this.restaurants.findOne(dto.restaurantId);

    const id = Math.max(0, ...this.repo.all().map((d) => d.id)) + 1;
    return this.repo.save({
      id,
      restaurantId: dto.restaurantId,
      name: dto.name,
      priceSantim: dto.priceSantim,
    });
  }
}
