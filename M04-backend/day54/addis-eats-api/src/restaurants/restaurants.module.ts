import { Module } from '@nestjs/common';
import { RestaurantsController } from './restaurants.controller.js';
import {
  InMemoryRestaurantRepository,
  RESTAURANT_REPOSITORY,
} from './restaurants.repository.js';
import { RestaurantsService } from './restaurants.service.js';

@Module({
  controllers: [RestaurantsController],
  providers: [
    RestaurantsService,
    {
      provide: RESTAURANT_REPOSITORY,
      useClass: InMemoryRestaurantRepository,
    },
  ],
  exports: [RestaurantsService],
})
export class RestaurantsModule {}
