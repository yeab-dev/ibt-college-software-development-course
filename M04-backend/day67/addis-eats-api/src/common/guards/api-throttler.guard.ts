import { HttpException, HttpStatus, type ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerLimitDetail } from '@nestjs/throttler';

/**
 * Day 63: the stock guard already registers a counter per route per tracker.
 * This subclass adds two course requirements:
 *   - a tracker of IP + target email on the credential routes, so five tries
 *     per address do not become five tries across every account;
 *   - a refusal that answers with Day 58's error shape and a Retry-After a
 *     well-behaved client can obey.
 */
export class ApiThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, any>): Promise<string> {
    const ip = await super.getTracker(req);
    const url = String(req.originalUrl ?? req.url ?? '');
    // Registration and login carry an email; refresh carries a token, so it
    // keeps the plain IP tracker.
    if (url.startsWith('/api/v1/auth/login') || url.startsWith('/api/v1/auth/register')) {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : 'unknown';
      return `${ip}:${email}`;
    }
    return ip;
  }

  protected override async throwThrottlingException(
    _context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    const { res } = this.getRequestResponse(_context);
    const retryAfter = Math.max(1, detail.timeToBlockExpire || Math.ceil(detail.ttl / 1000));
    this.setResponseHeader(res, 'Retry-After', retryAfter);
    this.setResponseHeader(res, 'X-RateLimit-Limit', detail.limit);
    this.setResponseHeader(res, 'X-RateLimit-Remaining', 0);

    // AllExceptionsFilter adds path, timestamp and requestId. Throwing an
    // HttpException (rather than ThrottlerException) also gives the exact
    // message the error contract expects — no "ThrottlerException:" prefix.
    throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
  }
}
