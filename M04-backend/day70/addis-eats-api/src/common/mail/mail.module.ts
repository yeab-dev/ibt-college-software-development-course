import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BrokenMailerService } from './broken-mailer.service.js';
import { ConsoleMailerService } from './console-mailer.service.js';
import { MAILER } from './mailer.service.js';
import { SmtpMailerService } from './smtp-mailer.service.js';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    ConsoleMailerService,
    SmtpMailerService,
    BrokenMailerService,
    {
      provide: MAILER,
      inject: [ConfigService, ConsoleMailerService, SmtpMailerService, BrokenMailerService],
      useFactory: (
        config: ConfigService,
        consoleMailer: ConsoleMailerService,
        smtp: SmtpMailerService,
        broken: BrokenMailerService,
      ) => {
        switch (config.get<string>('MAIL_DRIVER') ?? 'console') {
          case 'smtp': return smtp;
          case 'broken': return broken;
          default: return consoleMailer;
        }
      },
    },
  ],
  exports: [MAILER],
})
export class MailModule {}
