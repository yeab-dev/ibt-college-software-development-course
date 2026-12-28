import { Injectable } from '@nestjs/common';
import type { AiRequest, AiResponse, AiService } from './ai.service.js';

/** No key, no network: the ordinary spec suite uses this implementation. */
@Injectable()
export class FakeAiService implements AiService {
  async complete(input: AiRequest): Promise<AiResponse> {
    const lower = input.user.toLowerCase();
    const category = lower.includes('refund') || lower.includes('charge')
      ? 'BILLING'
      : lower.includes('late') || lower.includes('order')
        ? 'ORDER'
        : 'ACCOUNT';
    return {
      text: JSON.stringify({
        category,
        urgency: lower.includes('urgent') ? 'HIGH' : 'LOW',
        reply: 'We have received your message and will respond shortly.',
      }),
      promptTokens: 0,
      completionTokens: 0,
    };
  }
}
