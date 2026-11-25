import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { ApiThrottlerGuard } from './common/guards/api-throttler.guard.js';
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
    // Two limits: 300/minute for everybody, 5/15 minutes where a high rate is
    // never legitimate. In-memory storage is a Module 7 (Redis) problem.
    // Named throttlers otherwise bind to EVERY route in v6, so `strict` opts
    // in only where @Throttle({ strict: ... }) is present.
    ThrottlerModule.forRoot([
      { name: 'default', ttl: 60_000, limit: 300 },
      {
        name: 'strict',
        ttl: 900_000,
        limit: 5,
        skipIf: (context) =>
          !Reflect.getMetadata('THROTTLER:LIMITstrict', context.getHandler()) &&
          !Reflect.getMetadata('THROTTLER:LIMITstrict', context.getClass()),
      },
    ]),
    AuthModule,
    RestaurantsModule,
    DishesModule,
    OrdersModule,
    PaymentsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Throttle first: refuse a flood before verifying a token or loading a row.
    { provide: APP_GUARD, useClass: ApiThrottlerGuard },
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
