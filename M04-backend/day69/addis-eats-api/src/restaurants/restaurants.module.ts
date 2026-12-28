import { forwardRef, Module } from '@nestjs/common';
import { DishesModule } from '../dishes/dishes.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { RestaurantsController } from './restaurants.controller.js';
import {
  InMemoryRestaurantRepository,
  RESTAURANT_REPOSITORY,
} from './restaurants.repository.js';
import { RestaurantsService } from './restaurants.service.js';

@Module({
  imports: [forwardRef(() => DishesModule), forwardRef(() => OrdersModule)],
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
