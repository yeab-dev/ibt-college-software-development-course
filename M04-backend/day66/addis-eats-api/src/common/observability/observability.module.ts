import { Module } from '@nestjs/common';
import { BlockingService } from './blocking.service.js';
import { EventLoopService } from './event-loop.service.js';

/** Shared by the HTTP demo controller and the queue's lag-aware sweep. */
@Module({
  providers: [EventLoopService, BlockingService],
  exports: [EventLoopService, BlockingService],
})
export class ObservabilityModule {}
