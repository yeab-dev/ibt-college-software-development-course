import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PinoLogger } from 'nestjs-pino';
import OpenAI from 'openai';
import type { AiRequest, AiResponse, AiService } from './ai.service.js';

@Injectable()
export class OpenAiService implements AiService {
  private readonly client?: OpenAI;
  private readonly model: string;

  constructor(
    config: ConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(OpenAiService.name);
    const key = config.get<string>('OPENAI_API_KEY');
    this.client = key ? new OpenAI({ apiKey: key }) : undefined;
    this.model = config.get<string>('OPENAI_MODEL') ?? 'gpt-4o-mini';
  }

  async complete(input: AiRequest): Promise<AiResponse> {
    if (!this.client) throw new ServiceUnavailableException('OPENAI_API_KEY is not configured');
    const res = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: input.system },
        { role: 'user', content: input.user },
      ],
    });
    const inTok = res.usage?.prompt_tokens ?? 0;
    const outTok = res.usage?.completion_tokens ?? 0;
    this.logger.info({ model: this.model, promptTokens: inTok, completionTokens: outTok }, 'ai completed');
    return { text: res.choices[0]?.message?.content ?? '{}', promptTokens: inTok, completionTokens: outTok };
  }
}
