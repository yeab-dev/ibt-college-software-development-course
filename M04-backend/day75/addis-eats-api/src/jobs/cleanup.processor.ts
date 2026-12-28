import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { SWEEP_STALE, QUEUE_NAME } from '../common/jobs/job.constants.js';
import { EventLoopService } from '../common/observability/event-loop.service.js';

@Injectable()
@Processor(QUEUE_NAME)
export class CleanupProcessor extends WorkerHost {
  private readonly logger = new Logger(CleanupProcessor.name);

  constructor(private readonly loop: EventLoopService) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name !== SWEEP_STALE) return;
    this.logger.info(
      { job: SWEEP_STALE, jobId: job.id, reqId: job.data?.reqId, lagMs: this.loop.currentLagMs() },
      'stale order sweep completed',
    );
  }
}
