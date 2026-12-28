import { Injectable } from '@nestjs/common';
import type { MailerService } from './mailer.service.js';

/** For the retry demonstration: always fails, so BullMQ backs off five times. */
@Injectable()
export class BrokenMailerService implements MailerService {
  async send(): Promise<void> {
    throw new Error('SMTP offline (MAIL_DRIVER=broken)');
  }
}
