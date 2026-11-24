import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

/**
 * Stage 2. TEMPORARY SCAFFOLDING — deleted on Day 61 when JWT replaces it.
 * The key comes from configuration, never from a literal in this file.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const key = req.headers['x-api-key'];
    if (!key) throw new UnauthorizedException('x-api-key is required');

    const expected = this.config.get<string>('API_KEY');
    if (!expected || key !== expected) {
      throw new ForbiddenException('Invalid API key');
    }
    return true;
  }
}
