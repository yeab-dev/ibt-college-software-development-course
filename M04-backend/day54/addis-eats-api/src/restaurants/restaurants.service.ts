import { Inject, Injectable } from '@nestjs/common';
import { RestaurantNotFoundError } from './restaurant-not-found.error.js';
import type { Area, Restaurant } from './restaurant.types.js';
import {
  RESTAURANT_REPOSITORY,
  type RestaurantRepository,
} from './restaurants.repository.js';
import type { CreateRestaurantDto } from './dto/create-restaurant.dto.js';

@Injectable()
export class RestaurantsService {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly repository: RestaurantRepository,
  ) {}

  findAll(area?: Area): Restaurant[] {
    const rows = this.repository.all();
    return area ? rows.filter((r) => r.area === area) : rows;
  }

  findOne(id: number): Restaurant {
    const restaurant = this.repository.byId(id);
    if (!restaurant) throw new RestaurantNotFoundError(id);
    return restaurant;
  }

  create(dto: CreateRestaurantDto): Restaurant {
    const id = Math.max(0, ...this.repository.all().map((r) => r.id)) + 1;
    return this.repository.save({
      name: dto.name,
      area: dto.area,
      isOpen: dto.isOpen ?? true,
      id,
    });
  }
}
