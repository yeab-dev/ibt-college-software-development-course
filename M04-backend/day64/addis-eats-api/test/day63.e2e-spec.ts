import { json, urlencoded } from 'express';
import {
  ValidationPipe,
  VersioningType,
  type INestApplication,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import helmet from 'helmet';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { AllExceptionsFilter } from './../src/common/filters/all-exceptions.filter.js';
import { bodyLimitErrorHandler } from './../src/common/middleware/body-limit-error.middleware.js';
import { DEMO_PASSWORD } from './../src/users/users.seed.js';

/** Mirrors src/main.ts, so the checks exercise the real transport setup. */
describe('Day 63 — API security (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(() => {
    process.env.LOG_LEVEL = 'silent';
    process.env.JWT_ACCESS_SECRET = 'e2e-access-secret-value';
    process.env.JWT_REFRESH_SECRET = 'e2e-refresh-secret-value';
    delete process.env.JWT_ACCESS_TTL;
  });

  beforeEach(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = fixture.createNestApplication<App>({ bodyParser: false });
    app.use(helmet({ hsts: { maxAge: 31_536_000, includeSubDomains: true } }));
    app.enableCors({
      origin: ['https://addiseats.et'],
      credentials: false,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 86_400,
    });
    app.use(json({ limit: '1mb' }));
    app.use(urlencoded({ extended: true, limit: '1mb' }));
    app.use(bodyLimitErrorHandler);
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('1 · helmet removes X-Powered-By and sets HSTS and the other headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/restaurants')
      .expect(200);

    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['strict-transport-security']).toContain('max-age=31536000');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
  });

  it('2 · the CORS allow-list permits a named origin and omits the header for another', async () => {
    const allowed = await request(app.getHttpServer())
      .options('/api/v1/orders')
      .set('Origin', 'https://addiseats.et')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'https://addiseats.et',
    );
    expect(allowed.headers['access-control-max-age']).toBe('86400');

    const denied = await request(app.getHttpServer())
      .options('/api/v1/orders')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('3 · six wrong logins give five 401s and a 429 with Retry-After', async () => {
    const codes: number[] = [];
    let limited!: request.Response;
    for (let i = 0; i < 6; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'almaz@example.com', password: 'WrongPassword123' });
      codes.push(res.status);
      if (res.status === 429) limited = res;
    }

    expect(codes).toEqual([401, 401, 401, 401, 401, 429]);
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
    expect(limited.body.statusCode).toBe(429);
    expect(limited.body.message).toBe('Too many requests');
    expect(limited.body.path).toBe('/api/v1/auth/login');
    expect(limited.body.requestId).toBeTruthy();
    expect(JSON.stringify(limited.body)).not.toMatch(/stack|at .*\.ts:/);
  });

  it('4 · /health skips the throttle even past the global 300/minute limit', async () => {
    for (let i = 0; i < 305; i++) {
      const res = await request(app.getHttpServer()).get('/api/v1/health');
      expect(res.status).toBe(200);
    }
  });

  it('5 · roles in a registration body is a 400 naming the field', async () => {
    const attack = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'escalate@example.com',
        password: 'StrongPass123',
        roles: ['staff'],
      })
      .expect(400);
    expect(JSON.stringify(attack.body.message)).toContain('roles');

    const good = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'plain@example.com', password: 'StrongPass123' })
      .expect(201);
    expect(good.body.roles).toEqual(['customer']);
  });

  it('6 · a 5 MB body is refused with 413 in the usual error shape', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'big@example.com', password: 'x'.repeat(5 * 1024 * 1024) })
      .expect(413);

    expect(res.body.statusCode).toBe(413);
    expect(res.body.message).toBe('Payload too large');
    expect(res.body.requestId).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toMatch(/stack|entity\.too\.large/);
  });

  it('7 · browsing is not bound by the strict login limit', async () => {
    // Regression: in throttler v6 a named throttler applies to every route
    // unless it opts in. Twenty reads must stay under the generous limit.
    for (let i = 0; i < 20; i++) {
      await request(app.getHttpServer()).get('/api/v1/restaurants').expect(200);
    }
  });

  it('8 · a real login still works after the guards are in place', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'almaz@example.com', password: DEMO_PASSWORD })
      .expect(200);
    expect(res.body.accessToken).toBeTruthy();

    await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${res.body.accessToken as string}`)
      .expect(200);
  });
});
