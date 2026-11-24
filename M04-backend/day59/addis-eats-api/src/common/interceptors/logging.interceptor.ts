import {
  ExecutionContext,
  Injectable,
  Logger,
  type CallHandler,
  type NestInterceptor,
} from '@nestjs/common';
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
  private readonly logger = new Logger('HTTP');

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
    this.logger.log(
      `${req.method} ${req.url} -> ${handler} ${outcome} ${Date.now() - started}ms [${id}]`,
    );
  }
}
