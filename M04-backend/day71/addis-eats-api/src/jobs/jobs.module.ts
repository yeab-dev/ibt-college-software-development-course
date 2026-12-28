import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { QUEUE_NAME } from '../common/jobs/job.constants.js';
import { redisOptions } from '../common/jobs/redis-connection.js';
import { ObservabilityModule } from '../common/observability/observability.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { CleanupProcessor } from './cleanup.processor.js';
import { EmailProcessor } from './email.processor.js';
import { NotificationsListener } from './notifications.listener.js';

@Module({
  imports: [
    BullModule.registerQueueAsync({
      name: QUEUE_NAME,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: redisOptions(config.getOrThrow<string>('REDIS_URL')),
        defaultJobOptions: { removeOnComplete: 100, removeOnFail: 200 },
      }),
    }),
    NotificationsModule,
    OrdersModule,
    ObservabilityModule,
  ],
  providers: [EmailProcessor, CleanupProcessor, NotificationsListener],
  exports: [NotificationsListener],
})
export class JobsModule {}
