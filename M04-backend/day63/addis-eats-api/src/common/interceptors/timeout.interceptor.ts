import {
  ExecutionContext,
  Injectable,
  RequestTimeoutException,
  type CallHandler,
  type NestInterceptor,
} from '@nestjs/common';
import { catchError, throwError, timeout, TimeoutError } from 'rxjs';
import type { Observable } from 'rxjs';

const TIMEOUT_MS = 5000;

/** Registered after LoggingInterceptor, so the timer sits inside the timer. */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      timeout(TIMEOUT_MS),
      catchError((error: unknown) =>
        error instanceof TimeoutError
          ? throwError(() => new RequestTimeoutException())
          : throwError(() => error),
      ),
    );
  }
}
