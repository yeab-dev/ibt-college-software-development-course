import {
  MiddlewareConsumer,
  Module,
  NestModule,
} from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RestaurantsModule } from './restaurants/restaurants.module.js';
import { DishesModule } from './dishes/dishes.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { ApiKeyGuard } from './common/guards/api-key.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor.js';
import { DevUserMiddleware } from './common/middleware/dev-user.middleware.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { DevController } from './dev/dev.controller.js';
import { SlowService } from './dev/slow.service.js';
import { structuredLogger } from './logger.config.js';

const isProduction = process.env.NODE_ENV === 'production';

@Module({
  imports: [
    structuredLogger(),
    ConfigModule.forRoot({ isGlobal: true }),
    RestaurantsModule,
    DishesModule,
    OrdersModule,
    PaymentsModule,
  ],
  controllers: [AppController, ...(isProduction ? [] : [DevController])],
  providers: [
    AppService,
    ...(isProduction ? [] : [SlowService]),
    // Order is registration order: key first, then the route's @Roles metadata.
    { provide: APP_GUARD, useClass: ApiKeyGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Logging is outermost so its duration includes the timeout machinery.
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware, DevUserMiddleware).forRoutes('*');
  }
}
