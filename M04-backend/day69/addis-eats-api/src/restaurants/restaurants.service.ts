import { Inject, Injectable } from '@nestjs/common';
import { paginate, type Page } from '../page.js';
import { sortDirection } from '../query.js';
import type { FindRestaurantsQuery } from './dto/find-restaurants.query.js';
import { RestaurantNotFoundError } from './restaurant-not-found.error.js';
import type { Restaurant } from './restaurant.types.js';
import {
  RESTAURANT_REPOSITORY,
  type RestaurantRepository,
} from './restaurants.repository.js';

@Injectable()
export class RestaurantsService {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly repo: RestaurantRepository,
  ) {}

  private page(
    rows: Restaurant[],
    query: FindRestaurantsQuery,
  ): Page<Restaurant> {
    let filtered = rows;
    if (query.area?.length) {
      const areas = query.area;
      filtered = filtered.filter((r) => areas.includes(r.area));
    }
    if (query.isOpen !== undefined) {
      filtered = filtered.filter((r) => r.isOpen === query.isOpen);
    }

    const { key, direction } = sortDirection(query.sort);
    const sorted = [...filtered].sort(
      (a, b) => direction * String(a[key]).localeCompare(String(b[key])),
    );
    return paginate(sorted, query.limit, query.offset);
  }

  findAll(query: FindRestaurantsQuery): Page<Restaurant> {
    return this.page(this.repo.all(), query);
  }

  findOne(id: number): Restaurant {
    const restaurant = this.repo.byId(id);
    if (!restaurant) throw new RestaurantNotFoundError(id);
    return restaurant;
  }

  setImage(id: number, imageUrl: string, thumbUrl: string, imageKey: string, thumbKey: string): Restaurant {
    return this.repo.save({ ...this.findOne(id), imageUrl, thumbUrl, imageKey, thumbKey });
  }

  create(dto: { name: string; area: Restaurant['area']; isOpen?: boolean }): Restaurant {
    const id = Math.max(0, ...this.repo.all().map((r) => r.id)) + 1;
    return this.repo.save({
      name: dto.name,
      area: dto.area,
      isOpen: dto.isOpen ?? true,
      id,
    });
  }
}
