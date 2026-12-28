import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bullmq';
import { configSchema } from './config/config.validation.js';
import { redisOptions } from './common/jobs/redis-connection.js';
import { StorageModule } from './common/storage/storage.module.js';
import { MailModule } from './common/mail/mail.module.js';
import { AiModule } from './common/ai/ai.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { SupportModule } from './support/support.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { OrdersGateway } from './orders/orders.gateway.js';
import { RestaurantsGateway } from './restaurants/restaurants.gateway.js';
import { WsAuthService } from './common/websocket/ws-auth.service.js';
import { EventLoopService } from './common/observability/event-loop.service.js';
import { BlockingService } from './common/observability/blocking.service.js';
import { BlockController } from './common/observability/block.controller.js';
import { ImagePolicyGuard } from './common/storage/image-policy.guard.js';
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
    ConfigModule.forRoot({ isGlobal: true, validationSchema: configSchema }),
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: redisOptions(config.getOrThrow<string>('REDIS_URL')),
      }),
    }),
    StorageModule,
    MailModule,
    AiModule,
    NotificationsModule,
    SupportModule,
    JobsModule,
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
  controllers: [AppController, BlockController],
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
    { provide: APP_GUARD, useClass: ImagePolicyGuard },
    OrderPolicy,
    OrdersGateway,
    RestaurantsGateway,
    WsAuthService,
    EventLoopService,
    BlockingService,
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
