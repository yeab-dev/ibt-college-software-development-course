import {
  ExecutionContext,
  Injectable,
  type CallHandler,
  type NestInterceptor,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { Request } from 'express';

function requestId(req: Request): string | undefined {
  const header = req.headers['x-request-id'];
  return Array.isArray(header) ? header[0] : header;
}

/** Stages 3 and 6: the only component that sees both sides of the handler. */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(LoggingInterceptor.name);
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const started = Date.now();
    const id = requestId(req);
    const handler = `${context.getClass().name}.${context.getHandler().name}`;

    return next.handle().pipe(
      tap({
        next: () => this.log(req, handler, id, started, 'ok'),
        error: (error: unknown) =>
          this.log(
            req,
            handler,
            id,
            started,
            error instanceof Error ? error.name : 'error',
          ),
      }),
    );
  }

  private log(
    req: Request,
    handler: string,
    id: string | undefined,
    started: number,
    outcome: string,
  ): void {
    // Structured fields, not an interpolated sentence: queryable by duration,
    // handler and request id. Pino adds requestId from AsyncLocalStorage.
    this.logger.info(
      {
        method: req.method,
        url: req.url,
        handler,
        outcome,
        durationMs: Date.now() - started,
        requestId: id,
      },
      'HTTP request',
    );
  }
}
