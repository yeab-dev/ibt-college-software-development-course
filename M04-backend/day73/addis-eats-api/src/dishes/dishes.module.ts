import { forwardRef, Module } from '@nestjs/common';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { DishesController } from './dishes.controller.js';
import {
  DISH_REPOSITORY,
  InMemoryDishRepository,
} from './dishes.repository.js';
import { DishesService } from './dishes.service.js';

@Module({
  imports: [forwardRef(() => RestaurantsModule)],
  controllers: [DishesController],
  providers: [
    DishesService,
    {
      provide: DISH_REPOSITORY,
      useClass: InMemoryDishRepository,
    },
  ],
  exports: [DishesService],
})
export class DishesModule {}
