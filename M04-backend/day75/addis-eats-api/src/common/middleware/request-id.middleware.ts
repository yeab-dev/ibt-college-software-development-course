import { randomUUID } from 'node:crypto';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import { requestContext } from '../observability/request-context.js';
import type { NextFunction, Request, Response } from 'express';

function headerValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Stage 1: runs before routing, so it needs no controller or DTO context. */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incoming = headerValue(req.headers['x-request-id']);
    const id = incoming?.trim() ? incoming : randomUUID();

    // The filter and the logging interceptor read the id from the request.
    req.headers['x-request-id'] = id;
    // The client can quote this one string when it reports a failure.
    res.setHeader('x-request-id', id);

    // Everything downstream, including queued jobs, shares this one id.
    requestContext.run({ reqId: id }, next);
  }
}
