import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Options } from 'pino-http';
import { LoggerModule } from 'nestjs-pino';

/** pino-http's id comes from Day 59's middleware; the fallback covers any
 * middleware ordering where pino sees the request first. */
function requestId(req: IncomingMessage, res: ServerResponse): string {
  const header = req.headers['x-request-id'];
  const id = (Array.isArray(header) ? header[0] : header)?.trim() || randomUUID();
  req.headers['x-request-id'] = id;
  res.setHeader('x-request-id', id);
  return id;
}

export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.body.password',
  'req.body.passwordHash',
  'req.body.refreshHash',
  'req.body.refreshToken',
  'req.body.telebirrPhone',
  '*.phone',
  '*.telebirrPhone',
];

/** Kept separate from the module so the environment rules can be tested. */
export function pinoHttpOptions(): Options {
  return {
    level: process.env.LOG_LEVEL ?? 'info',
    genReqId: requestId,
    // pino-http's own key names: only responseTime needs renaming here.
    customAttributeKeys: { responseTime: 'durationMs' },
    // Bind requestId to the request logger, which nestjs-pino puts into
    // AsyncLocalStorage. Every PinoLogger call in the service layer and the
    // completion line then shares one top-level field — without passing an
    // id through a single method signature. `customAttributeKeys.reqId`
    // cannot do this: it only names pino-http's quiet-mode request id.
    customProps: (req: IncomingMessage) => ({
      requestId: (Array.isArray(req.headers['x-request-id'])
        ? req.headers['x-request-id'][0]
        : req.headers['x-request-id']) ?? '',
    }),
    // One list for every line from every file, not forty call sites.
    redact: { paths: REDACTED_PATHS, censor: '[redacted]' },
    // Pretty is a laptop exception; JSON to stdout is the default.
    transport:
      process.env.NODE_ENV === 'development'
        ? { target: 'pino-pretty' }
        : undefined,
  };
}

export function structuredLogger() {
  return LoggerModule.forRoot({ pinoHttp: pinoHttpOptions() });
}
