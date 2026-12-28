import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { MailerService, SendMailInput } from './mailer.service.js';
import { maskEmail } from './mailer.service.js';

@Injectable()
export class SmtpMailerService implements MailerService {
  private readonly logger = new Logger(SmtpMailerService.name);
  private readonly transport: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.transport = createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: Number(config.get<string>('SMTP_PORT') ?? 587),
      secure: false,
    });
    this.from = config.get<string>('MAIL_FROM') ?? 'no-reply@addiseats.et';
  }

  async send(input: SendMailInput): Promise<void> {
    await this.transport.sendMail({ from: this.from, ...input });
    this.logger.log(`mail sent to ${maskEmail(input.to)}`);
  }
}
