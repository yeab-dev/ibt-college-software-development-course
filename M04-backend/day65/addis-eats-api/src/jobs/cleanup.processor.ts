import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { SWEEP_STALE, QUEUE_NAME } from '../common/jobs/job.constants.js';
import { EventLoopService } from '../common/observability/event-loop.service.js';

@Injectable()
@Processor(QUEUE_NAME)
export class CleanupProcessor extends WorkerHost {
  constructor(
    private readonly loop: EventLoopService,
    private readonly logger: PinoLogger,
  ) {
    super();
    this.logger.setContext(CleanupProcessor.name);
  }

  async process(job: Job): Promise<void> {
    if (job.name !== SWEEP_STALE) return;
    this.logger.info(
      { job: SWEEP_STALE, jobId: job.id, reqId: job.data?.reqId, lagMs: this.loop.currentLagMs() },
      'stale order sweep completed',
    );
  }
}
