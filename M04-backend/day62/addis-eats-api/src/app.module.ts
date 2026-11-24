import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { structuredLogger } from './logger.config.js';
import { RestaurantsModule } from './restaurants/restaurants.module.js';
import { DishesModule } from './dishes/dishes.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { OrderPolicy } from './orders/order.policy.js';
import { OrderPolicyGuard } from './orders/order-policy.guard.js';
import { PaymentsModule } from './payments/payments.module.js';

@Module({
  imports: [
    structuredLogger(),
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    RestaurantsModule,
    DishesModule,
    OrdersModule,
    PaymentsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Authenticate first, then authorise the now-real req.user. Protected is
    // the default; @Public() is the deliberate exception.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Last: loads the resource and asks the policy. Needs req.user and roles.
    { provide: APP_GUARD, useClass: OrderPolicyGuard },
    OrderPolicy,
    // Logging is outermost so its duration includes the timeout machinery.
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Day 59's fake x-user-roles middleware is gone; JwtStrategy sets req.user.
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
