import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AI } from './ai.service.js';
import { FakeAiService } from './fake-ai.service.js';
import { OpenAiService } from './openai-ai.service.js';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    FakeAiService,
    OpenAiService,
    {
      provide: AI,
      inject: [ConfigService, FakeAiService, OpenAiService],
      useFactory: (config: ConfigService, fake: FakeAiService, openai: OpenAiService) =>
        config.get<string>('AI_DRIVER') === 'openai' ? openai : fake,
    },
  ],
  exports: [AI],
})
export class AiModule {}
