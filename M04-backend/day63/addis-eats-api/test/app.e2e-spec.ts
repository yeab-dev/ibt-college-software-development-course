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
import { DEMO_PASSWORD } from './../src/users/users.seed.js';
import { configureSwagger } from './../src/swagger.setup.js';

const ACCESS_SECRET = 'e2e-access-secret-value';
const REFRESH_SECRET = 'e2e-refresh-secret-value';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

describe('Day 61 — real users and JWT (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = ACCESS_SECRET;
    process.env.JWT_REFRESH_SECRET = REFRESH_SECRET;
    delete process.env.JWT_ACCESS_TTL;
  });

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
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

  const login = async (email: string, password = DEMO_PASSWORD) => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    return res.body as Tokens;
  };
  const bearer = (token: string) => `Bearer ${token}`;

  it('1 · register returns a user with no hash; a duplicate answers 409', async () => {
    const body = {
      email: 'new.customer@example.com',
      password: 'AnotherPass123',
    };
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send(body)
      .expect(201);
    expect(created.body.email).toBe(body.email);
    expect(created.body.roles).toEqual(['customer']);
    expect(JSON.stringify(created.body)).not.toMatch(/hash|password/i);

    const duplicate = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send(body)
      .expect(409);
    expect(duplicate.body.message).toBe('Email already registered');
  });

  it('2 · login gives one message for both failures', async () => {
    for (const password of ['WrongPassword123', DEMO_PASSWORD]) {
      const email = password === DEMO_PASSWORD ? 'nobody@example.com' : 'almaz@example.com';
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(401);
      expect(res.body.message).toBe('Invalid credentials');
    }
  });

  it('3 · a valid token opens /orders; no token and a tampered token do not', async () => {
    const tokens = await login('almaz@example.com');
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();
    expect(JSON.stringify(tokens)).not.toMatch(/hash|password/i);

    await request(app.getHttpServer()).get('/api/v1/orders').expect(401);

    const parts = tokens.accessToken.split('.');
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    payload.roles = ['staff'];
    parts[1] = Buffer.from(JSON.stringify(payload)).toString('base64url');
    await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('authorization', bearer(parts.join('.')))
      .expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('authorization', bearer(tokens.accessToken))
      .expect(200);
  });

  it('4 · the menu is public; /me returns the real user', async () => {
    await request(app.getHttpServer()).get('/api/v1/restaurants').expect(200);
    await request(app.getHttpServer()).get('/api/v1/dishes').expect(200);
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    const tokens = await login('staff@example.com');
    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('authorization', bearer(tokens.accessToken))
      .expect(200);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      email: 'staff@example.com',
      roles: ['staff'],
    });
    expect(JSON.stringify(res.body)).not.toMatch(/hash/i);
  });

  it('5 · RolesGuard reads roles from the token', async () => {
    const customer = await login('almaz@example.com');
    const denied = await request(app.getHttpServer())
      .post('/api/v1/restaurants')
      .set('authorization', bearer(customer.accessToken))
      .send({ name: 'Sishu', area: 'Kazanchis' })
      .expect(403);
    expect(denied.body.message).toContain('staff');

    const staff = await login('staff@example.com');
    await request(app.getHttpServer())
      .post('/api/v1/restaurants')
      .set('authorization', bearer(staff.accessToken))
      .send({ name: 'Sishu', area: 'Kazanchis' })
      .expect(201);
  });

  it('6 · refresh rotates both tokens; replay and access-token substitution fail', async () => {
    const tokens = await login('almaz@example.com');
    const refreshed = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: tokens.refreshToken })
      .expect(200);
    expect(refreshed.body.accessToken).not.toBe(tokens.accessToken);
    expect(refreshed.body.refreshToken).not.toBe(tokens.refreshToken);

    for (const presented of [tokens.refreshToken, tokens.accessToken]) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: presented })
        .expect(401);
    }
    await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('authorization', bearer(refreshed.body.accessToken))
      .expect(200);
  });

  it('7 · an expired access token is 401 and the refresh still works', async () => {
    process.env.JWT_ACCESS_TTL = '1s';
    const tokens = await login('almaz@example.com');
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('authorization', bearer(tokens.accessToken))
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: tokens.refreshToken })
      .expect(200);
    delete process.env.JWT_ACCESS_TTL;
  }, 10_000);

  it('8 · Swagger offers bearer auth and marks protected operations', () => {
    const document = configureSwagger(app) as {
      components: { securitySchemes: Record<string, unknown> };
      paths: Record<
        string,
        Record<string, { summary?: string; security?: unknown[] }>
      >;
    };
    expect(document.components.securitySchemes['bearer']).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });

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
    }
    expect(document.paths['/api/v1/orders'].get.security).toEqual([
      { bearer: [] },
    ]);
    expect(document.paths['/api/v1/restaurants'].get.security).toBeUndefined();
    expect(document.paths['/api/v1/auth/login'].post.security).toBeUndefined();
  });

  it('9 · a documented order body places a real order', async () => {
    const tokens = await login('almaz@example.com');
    const res = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('authorization', bearer(tokens.accessToken))
      .send({
        customer: 'Almaz',
        area: 'Bole',
        restaurantId: 1,
        telebirrPhone: '0912345678',
        lines: [{ dishId: 1, quantity: 2 }],
        totalSantim: 1,
      })
      .expect(201);
    expect(res.headers.location).toBe(`/api/v1/orders/${res.body.id}`);
    expect(res.body.totalSantim).toBe(70000);
  });

  it('10 · a stranger’s order and a missing order answer the same 404', async () => {
    const almaz = await login('almaz@example.com');
    const dawit = await login('dawit@example.com');
    const staff = await login('staff@example.com');

    await request(app.getHttpServer())
      .get('/api/v1/orders/1')
      .set('authorization', bearer(almaz.accessToken))
      .expect(200);

    const hidden = await request(app.getHttpServer())
      .get('/api/v1/orders/1')
      .set('authorization', bearer(dawit.accessToken))
      .expect(404);
    const missing = await request(app.getHttpServer())
      .get('/api/v1/orders/9999')
      .set('authorization', bearer(dawit.accessToken))
      .expect(404);

    expect(hidden.body.message).toBe('Order not found');
    expect(hidden.body.message).toBe(missing.body.message);
    expect(Object.keys(hidden.body).sort()).toEqual(
      Object.keys(missing.body).sort(),
    );

    await request(app.getHttpServer())
      .get('/api/v1/orders/1')
      .set('authorization', bearer(staff.accessToken))
      .expect(200);
  });

  it('11 · GET /orders filters the collection, not just the member', async () => {
    const cases: Array<[string, number, string, number]> = [
      ['almaz@example.com', 4, 'customerId', 1],
      ['dawit@example.com', 4, 'customerId', 2],
      ['courier@example.com', 3, 'courierId', 3],
      ['staff@example.com', 14, 'customerId', 0],
    ];
    for (const [email, total, key, value] of cases) {
      const tokens = await login(email);
      const res = await request(app.getHttpServer())
        .get('/api/v1/orders')
        .set('authorization', bearer(tokens.accessToken))
        .expect(200);
      expect(res.body.total, email).toBe(total);
      if (email !== 'staff@example.com') {
        expect(res.body.items.every((item: Record<string, number>) => item[key] === value)).toBe(true);
      }
    }
  });

  it('12 · roles refuse first; state refuses a visible order', async () => {
    const almaz = await login('almaz@example.com');
    const courier = await login('courier@example.com');

    await request(app.getHttpServer())
      .delete('/api/v1/orders/1')
      .set('authorization', bearer(almaz.accessToken))
      .expect(204);
    await request(app.getHttpServer())
      .delete('/api/v1/orders/2')
      .set('authorization', bearer(courier.accessToken))
      .expect(403);
    await request(app.getHttpServer())
      .patch('/api/v1/orders/3/status')
      .set('authorization', bearer(almaz.accessToken))
      .send({ status: 'DELIVERED' })
      .expect(403);
    await request(app.getHttpServer())
      .patch('/api/v1/orders/3/status')
      .set('authorization', bearer(courier.accessToken))
      .send({ status: 'DELIVERED' })
      .expect(200);
    // Own, visible, but no longer cancellable: a real 403.
    await request(app.getHttpServer())
      .delete('/api/v1/orders/9')
      .set('authorization', bearer(almaz.accessToken))
      .expect(403);
  });

  it('13 · the kitchen’s restaurantId rides in the token', async () => {
    const kitchen = await login('kitchen@example.com');
    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('authorization', bearer(kitchen.accessToken))
      .expect(200);
    expect(me.body.restaurantId).toBe(1);

    const list = await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('authorization', bearer(kitchen.accessToken))
      .expect(200);
    expect(list.body.total).toBe(4);
    expect(
      list.body.items.every(
        (item: Record<string, number>) => item.restaurantId === 1,
      ),
    ).toBe(true);
  });

  afterEach(async () => {
    await app.close();
  });
});
