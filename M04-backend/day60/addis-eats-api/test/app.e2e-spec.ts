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
import { configureSwagger } from './../src/swagger.setup.js';

const API_KEY = 'e2e-test-key';

describe('Day 59 + 60 cross-cutting concerns (e2e)', () => {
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

  it('8 · Swagger documents every operation, with summaries and failure codes', () => {
    const document = configureSwagger(app) as {
      info: { title: string; description: string };
      tags: Array<{ name: string }>;
      security?: unknown[];
      components: { securitySchemes: Record<string, unknown> };
      paths: Record<
        string,
        Record<
          string,
          {
            summary?: string;
            responses: Record<string, unknown>;
            requestBody?: { content: Record<string, { schema: unknown }> };
          }
        >
      >;
    };

    expect(document.info.title).toBe('Addis Eats API');
    expect(document.info.description).toContain('santim');
    expect(document.info.description).toContain('TeleBirr');
    expect(document.tags.map((tag) => tag.name)).toEqual([
      'restaurants',
      'dishes',
      'orders',
    ]);
    expect(document.components.securitySchemes['api-key']).toEqual({
      type: 'apiKey',
      in: 'header',
      name: 'x-api-key',
    });
    expect(document.security).toEqual([{ 'api-key': [] }]);

    const operations = Object.entries(document.paths).flatMap(
      ([path, item]) =>
        Object.entries(item)
          .filter(([method]) =>
            ['get', 'post', 'patch', 'put', 'delete'].includes(method),
          )
          .map(([method, operation]) => ({ path, method, operation })),
    );
    expect(operations.length).toBeGreaterThanOrEqual(12);
    for (const { path, method, operation } of operations) {
      expect(operation.summary, `${method.toUpperCase()} ${path}`).toBeTruthy();
      const codes = Object.keys(operation.responses);
      expect(codes.some((code) => code.startsWith('4')), path).toBe(true);
    }
    expect(
      document.paths['/api/v1/orders'].post.requestBody?.content[
        'application/json'
      ].schema,
    ).toEqual({ $ref: '#/components/schemas/CreateOrderDto' });
  });

  it('9 · the documented order body really places an order (Try it out)', async () => {
    const res = await withKey(
      request(app.getHttpServer()).post('/api/v1/orders'),
    )
      .set('authorization', 'Bearer super-secret-token')
      .set('x-request-id', 'd60-e2e-try-it-out')
      .send({
        customer: 'Almaz',
        area: 'Bole',
        restaurantId: 1,
        telebirrPhone: '0912345678',
        lines: [{ dishId: 1, quantity: 2 }],
        totalSantim: 1, // deliberately wrong: the server must ignore it
      })
      .expect(201);

    expect(res.headers.location).toBe(`/api/v1/orders/${res.body.id}`);
    expect(res.body.totalSantim).toBe(70000);
    expect(res.body.status).toBe('PENDING');
    expect(res.body.telebirrPhone).toBe('0912345678'); // in the response only
  });

  afterEach(async () => {
    await app.close();
  });
});
