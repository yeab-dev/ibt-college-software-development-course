import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import {
  InMemoryOrderRepository,
  ORDER_REPOSITORY,
} from './orders.repository.js';
import { SEED_ORDERS } from './seed-orders.js';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';

@Module({
  imports: [RestaurantsModule],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    {
      provide: ORDER_REPOSITORY,
      useValue: new InMemoryOrderRepository(SEED_ORDERS),
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
