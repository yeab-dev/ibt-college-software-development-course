import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { AllExceptionsFilter } from './../src/common/filters/all-exceptions.filter.js';

const API_KEY = 'e2e-test-key';

describe('Day 59 cross-cutting concerns (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(() => {
    process.env.API_KEY = API_KEY;
  });

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // The same wiring as bootstrap(), so the guards/interceptors see a real app.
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

  const withKey = (req: request.Test) => req.set('x-api-key', API_KEY);

  it('1 · generates a request id on every response', async () => {
    const res = await withKey(
      request(app.getHttpServer()).get('/api/v1/restaurants'),
    ).expect(200);
    expect(res.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it('2 · echoes a caller-supplied request id, including in the error body', async () => {
    const res = await withKey(
      request(app.getHttpServer())
        .get('/api/v1/orders/99999')
        .set('x-request-id', 'mine-123'),
    ).expect(404);
    expect(res.headers['x-request-id']).toBe('mine-123');
    expect(res.body.requestId).toBe('mine-123');
  });

  it('3 · refuses a missing key with 401 and a wrong key with 403', async () => {
    const missing = await request(app.getHttpServer())
      .delete('/api/v1/orders/1')
      .expect(401);
    expect(missing.body.message).toBe('x-api-key is required');
    expect(missing.headers['x-request-id']).toBeDefined();

    const wrong = await request(app.getHttpServer())
      .delete('/api/v1/orders/1')
      .set('x-api-key', 'wrong')
      .expect(403);
    expect(wrong.body.message).toBe('Invalid API key');
  });

  it('4 · lets a valid key through', async () => {
    await withKey(request(app.getHttpServer()).delete('/api/v1/orders/1')).expect(
      204,
    );
  });

  it('5 · @Roles("staff") blocks a non-staff caller and allows staff', async () => {
    const denied = await withKey(
      request(app.getHttpServer())
        .get('/api/v1/debug/staff')
        .set('x-user-roles', 'customer'),
    ).expect(403);
    expect(denied.body.message).toContain('staff');

    const allowed = await withKey(
      request(app.getHttpServer())
        .get('/api/v1/debug/staff')
        .set('x-user-roles', 'staff'),
    ).expect(200);
    expect(allowed.body).toEqual({ ok: true, role: 'staff' });
  });

  it('6 · ParseAreaPipe normalises bole/BOLE and rejects adama', async () => {
    for (const value of ['bole', 'BOLE']) {
      const res = await withKey(
        request(app.getHttpServer()).get(
          `/api/v1/restaurants/by-area?area=${value}`,
        ),
      ).expect(200);
      expect(res.body.area).toBe('Bole');
    }

    const bad = await withKey(
      request(app.getHttpServer()).get(
        '/api/v1/restaurants/by-area?area=adama',
      ),
    ).expect(400);
    expect(bad.body.message).toContain('area must be one of');
  });

  it('7 · a six-second handler answers 408', async () => {
    const res = await withKey(
      request(app.getHttpServer()).get('/api/v1/debug/slow?ms=6000'),
    )
      .timeout(10_000)
      .expect(408);
    expect(res.body.statusCode).toBe(408);
    expect(res.body.requestId).toBeDefined();
  }, 15_000);

  afterEach(async () => {
    await app.close();
  });
});
