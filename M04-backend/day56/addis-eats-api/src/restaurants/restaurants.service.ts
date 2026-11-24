import { Inject, Injectable } from '@nestjs/common';
import { paginate, type Page } from '../page.js';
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

  private page(rows: Restaurant[], query: FindRestaurantsQuery): Page<Restaurant> {
    let filtered = rows;
    if (query.area) filtered = filtered.filter((r) => r.area === query.area);
    if (query.isOpen !== undefined) {
      filtered = filtered.filter((r) => r.isOpen === query.isOpen);
    }

    const sorted = [...filtered].sort((a, b) =>
      query.sort === 'area' ? a.area.localeCompare(b.area) : a.name.localeCompare(b.name),
    );
    return paginate(sorted, query.limit, query.offset);
  }

  findAll(query: FindRestaurantsQuery): Page<Restaurant> {
    return this.page(this.repo.all(), query);
  }

  findOpen(query: FindRestaurantsQuery): Page<Restaurant> {
    return this.page(
      this.repo.all().filter((r) => r.isOpen),
      {
        area: query.area,
        isOpen: true,
        limit: query.limit,
        offset: query.offset,
        sort: query.sort,
      },
    );
  }

  findOne(id: number): Restaurant {
    const restaurant = this.repo.byId(id);
    if (!restaurant) throw new RestaurantNotFoundError(id);
    return restaurant;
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
