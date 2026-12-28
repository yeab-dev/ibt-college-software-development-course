import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { MailerService, SendMailInput } from './mailer.service.js';
import { maskEmail } from './mailer.service.js';

@Injectable()
export class ConsoleMailerService implements MailerService {
  private readonly logger = new Logger(ConsoleMailerService.name);

  constructor(private readonly config: ConfigService) {}

  async send(input: SendMailInput): Promise<void> {
    const dir = this.config.get<string>('MAIL_DIR') ?? join(process.cwd(), 'tmp/mail');
    await mkdir(dir, { recursive: true });
    const file = join(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.html`);
    await writeFile(file, `${input.subject}\n${input.text}\n\n${input.html}`, 'utf8');
    this.logger.log(`mail queued to ${maskEmail(input.to)} -> ${file}`);
  }
}
