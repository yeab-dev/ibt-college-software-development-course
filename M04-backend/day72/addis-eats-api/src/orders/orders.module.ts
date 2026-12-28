import { forwardRef, Module } from '@nestjs/common';
import { DishesModule } from '../dishes/dishes.module.js';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { OrdersController } from './orders.controller.js';
import {
  InMemoryOrderRepository,
  ORDER_REPOSITORY,
} from './orders.repository.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [
    forwardRef(() => RestaurantsModule),
    forwardRef(() => DishesModule),
  ],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    {
      provide: ORDER_REPOSITORY,
      useClass: InMemoryOrderRepository,
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
