import { randomUUID } from 'node:crypto';
import { PayloadTooLargeException } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * express.json() raises a plain `entity.too.large` error from middleware that
 * runs before Nest's router. Hand it to Nest as an HttpException so the global
 * filter produces the same five-field body as every other API error.
 */
export function bodyLimitErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: unknown }).type === 'entity.too.large'
  ) {
    // This error happens before RequestIdMiddleware, so supply the id here
    // too; otherwise a 413 would be the one response with no requestId.
    const existing = req.headers['x-request-id'];
    const id = (Array.isArray(existing) ? existing[0] : existing)?.trim() || randomUUID();
    req.headers['x-request-id'] = id;
    res.setHeader('x-request-id', id);
    next(new PayloadTooLargeException('Payload too large'));
    return;
  }
  next(err);
}
