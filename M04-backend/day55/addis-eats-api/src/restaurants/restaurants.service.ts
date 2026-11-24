import { Inject, Injectable } from '@nestjs/common';
import type { Area, Restaurant } from './restaurant.types.js';
import {
  RESTAURANT_REPOSITORY,
  type RestaurantRepository,
} from './restaurants.repository.js';
import type { CreateRestaurantDto } from './dto/create-restaurant.dto.js';
import { RestaurantNotFoundError } from './restaurant-not-found.error.js';

@Injectable()
export class RestaurantsService {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly repo: RestaurantRepository,
  ) {}

  findAll(area?: Area): Restaurant[] {
    const rows = this.repo.all();
    return area ? rows.filter((r) => r.area === area) : rows;
  }

  findOpen(): Restaurant[] {
    return this.repo.all().filter((r) => r.isOpen);
  }

  findOne(id: number): Restaurant {
    const hit = this.repo.byId(id);
    if (!hit) throw new RestaurantNotFoundError(id);
    return hit;
  }

  create(dto: CreateRestaurantDto): Restaurant {
    const id = Math.max(0, ...this.repo.all().map((r) => r.id)) + 1;
    return this.repo.save({
      name: dto.name,
      area: dto.area,
      isOpen: dto.isOpen ?? true,
      id,
    });
  }
}
