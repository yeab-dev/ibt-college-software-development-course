import { Module } from '@nestjs/common';
import { DishesModule } from '../dishes/dishes.module.js';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [RestaurantsModule, DishesModule],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
