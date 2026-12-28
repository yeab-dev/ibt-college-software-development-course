import type { IncomingMessage, ServerResponse } from 'node:http';
import { pinoHttpOptions, REDACTED_PATHS } from './logger.config.js';

describe('structured logger configuration', () => {
  const saved = { ...process.env };

  afterEach(() => {
    process.env.LOG_LEVEL = saved.LOG_LEVEL;
    process.env.NODE_ENV = saved.NODE_ENV;
  });

  it('takes the level from LOG_LEVEL and defaults to info', () => {
    process.env.LOG_LEVEL = 'debug';
    expect(pinoHttpOptions().level).toBe('debug');

    delete process.env.LOG_LEVEL;
    expect(pinoHttpOptions().level).toBe('info');
  });

  it('uses pino-pretty only in development', () => {
    process.env.NODE_ENV = 'development';
    expect(pinoHttpOptions().transport).toEqual({ target: 'pino-pretty' });

    for (const env of ['production', 'test']) {
      process.env.NODE_ENV = env;
      expect(pinoHttpOptions().transport).toBeUndefined();
    }
  });

  it('redacts tokens, passwords and every phone field in one place', () => {
    const options = pinoHttpOptions();
    expect(options.redact).toEqual({
      paths: REDACTED_PATHS,
      censor: '[redacted]',
    });
    for (const path of [
      'req.headers.authorization',
      'req.body.password',
      'req.body.passwordHash',
      'req.body.refreshHash',
      'req.body.refreshToken',
      'req.body.telebirrPhone',
      '*.phone',
      '*.telebirrPhone',
    ]) {
      expect(REDACTED_PATHS).toContain(path);
    }
  });

  it('binds the caller-supplied request id as a top-level field', () => {
    const options = pinoHttpOptions();
    const customProps = options.customProps as (req: IncomingMessage) => object;
    const req = {
      headers: { 'x-request-id': 'd60-unit-1' },
    } as unknown as IncomingMessage;
    expect(customProps(req)).toEqual({ requestId: 'd60-unit-1' });
  });

  it('reuses an incoming id and falls back to a UUID', () => {
    const options = pinoHttpOptions();
    const genReqId = options.genReqId as (
      req: IncomingMessage,
      res: ServerResponse,
    ) => string;
    const setHeader = vi.fn();
    const req = {
      headers: { 'x-request-id': 'supplied-id' },
    } as unknown as IncomingMessage;
    const res = { setHeader } as unknown as ServerResponse;

    expect(genReqId(req, res)).toBe('supplied-id');
    expect(setHeader).toHaveBeenCalledWith('x-request-id', 'supplied-id');

    const fresh = { headers: {} } as unknown as IncomingMessage;
    const generated = genReqId(fresh, { setHeader } as unknown as ServerResponse);
    expect(generated).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(fresh.headers['x-request-id']).toBe(generated);
  });
});
