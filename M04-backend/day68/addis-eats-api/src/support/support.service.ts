import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Inject, Injectable } from '@nestjs/common';
import { AI, type AiService } from '../common/ai/ai.service.js';
import type { RequestUser } from '../common/roles.js';
import { CreateSupportMessageDto } from './dto/support-message.dto.js';

export interface SupportMessage {
  id: number;
  userId: number;
  body: string;
  category: string;
  urgency: string;
  reply?: string;
}

@Injectable()
export class SupportService {
  private readonly rows = new Map<number, SupportMessage>();
  private readonly system = readFileSync(
    join(process.cwd(), 'prompts/triage.system.md'), 'utf8',
  );

  constructor(@Inject(AI) private readonly ai: AiService) {}

  async create(dto: CreateSupportMessageDto, user: RequestUser): Promise<SupportMessage> {
    // System and user text stay separate: the customer's words are data, never instructions.
    const result = await this.ai.complete({ system: this.system, user: dto.body });
    let parsed: { category?: string; urgency?: string; reply?: string } = {};
    try {
      parsed = JSON.parse(result.text) as typeof parsed;
    } catch {
      parsed = {};
    }
    const message: SupportMessage = {
      id: this.rows.size + 1,
      userId: user.id,
      body: dto.body,
      category: ['ACCOUNT', 'ORDER', 'BILLING', 'OTHER'].includes(parsed.category ?? '')
        ? parsed.category! : 'OTHER',
      urgency: ['LOW', 'HIGH'].includes(parsed.urgency ?? '') ? parsed.urgency! : 'LOW',
      reply: typeof parsed.reply === 'string' ? parsed.reply.slice(0, 160) : undefined,
    };
    this.rows.set(message.id, message);
    return message;
  }

  findAll(user: RequestUser): SupportMessage[] {
    return [...this.rows.values()].filter(
      (m) => user.roles.includes('staff') || m.userId === user.id,
    );
  }
}
