<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

Copy `.env.example` to `.env` and set **both** `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` before starting the app (see Day 61 below). `.env` is ignored by git; no secret value is committed.

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It installs `@nestjs/observe`, wires it into `AppModule` and `main.ts`, and writes the app key and secret into `.env`, which every `nest start` script (`start`, `start:dev`, `start:debug`) then loads. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/sdk) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

## Day 56 — response-shape decision

Every collection endpoint returns the same envelope, `Page<T>`:

```json
{ "items": [], "total": 14, "limit": 20, "offset": 0 }
```

`items` holds bare resource objects; it is not itself paged. `total` is the count after filtering but before paging, so a client can compute the number of pages without issuing a second request. `limit` and `offset` echo the values actually applied after validation (defaults: `limit=20`, `offset=0`, cap `limit<=50`). Single-resource endpoints return a bare object, creates return 201 with the created object, `DELETE /api/orders/:id` returns 204 with no body, and errors keep the framework's `{ statusCode, message, error }` shape (domain 404s use `{ statusCode, message }`).

This decision was recorded before the route table was written: see `docs/day56-notes.md` for the full route list and the deliberate route-order break.

## Day 57 — versioning and query conventions

All routes are now under `/api/v1`; unversioned paths answer 404. The naming audit and the two renames are in `docs/audit-checklist.md`, and the API's standard is `docs/api-standard.md`.

Reserved query names, which no resource field may use: `sort`, `fields`, `q`, `limit`, `offset`, `after`. Filters are comma-separated on one key (`?status=PENDING,PREPARING`), descending sort is marked with a leading minus (`?sort=-totalSantim`), and `?fields=id,name,area` shrinks the restaurants collection to those keys.

## Day 58 — validation and errors

`POST /api/v1/orders` now requires `customer`, `area`, `restaurantId`, a TeleBirr `telebirrPhone`, and at least one `lines` item with `dishId` and `quantity`. Unknown fields are rejected (`forbidNonWhitelisted: true`) and the total is computed on the server from the dishes, never trusted from the client.

Every failure has the same five fields — `statusCode`, `message`, `path`, `timestamp`, `requestId` — produced by one global `AllExceptionsFilter`. Illegal state changes answer 409, not 400. The twelve failing examples live in `bad-requests/`; run `./bad-requests/run-all.sh` with the API listening to check them all. Full reasoning is in `docs/day58-notes.md`.

## Day 59 — cross-cutting concerns

Four new stages of the request lifecycle are implemented in `src/common/`: `RequestIdMiddleware`, `ApiKeyGuard` + `RolesGuard`, `LoggingInterceptor` + `TimeoutInterceptor`, and `ParseAreaPipe`. Guards and interceptors are registered through `APP_GUARD` / `APP_INTERCEPTOR` so the container can inject their dependencies; middleware is applied to every route through `MiddlewareConsumer`.

At the time, start the API with `API_KEY=<your key> npm run start` (see the Day 59 notes). Every response then carried `x-request-id`; a missing API key was 401 and a wrong one 403. `GET /api/v1/debug/staff` with `x-user-roles: staff` passes `@Roles('staff')`; without it the route is 403. `GET /api/v1/debug/slow?ms=6000` answers 408 after five seconds. `GET /api/v1/restaurants/by-area?area=bole` proves the pipe. The Day 59 `.http` file was removed with the scaffolding; `docs/day59-notes.md` records its calls.

The API key, the `x-user-roles` stub and the debug routes were scaffolding: Day 61 replaced the first two with JWT and removed the last. This section is kept as history; see `docs/day59-notes.md` for the choice table and `docs/day61-notes.md` for what replaced it.

## Day 60 — structured logs and generated docs

The framework logger is replaced with `nestjs-pino`. `LOG_LEVEL` sets the level; JSON goes to stdout by default and `pino-pretty` is used only when `NODE_ENV=development`. `customProps` binds the Day 59 request id as a **top-level** `requestId`, so the service log, the interceptor log and pino's completion line all carry the same value. `OrdersService.create` logs `orderId`, `area`, `restaurantId` and `totalSantim` — never the phone number. Redaction (`authorization`, `x-api-key`, passwords and phone fields) lives in one list in `src/logger.config.ts`, not at each call site.

Run `./check-logs.sh` after `npm run build`. It registers a user, logs in, then sends a request carrying a bearer token and a TeleBirr phone; it fails if any raw value appears in the log, if a line is not a single JSON object, or if the three lines from that request do not share `requestId`. Day 61 updated it for bearer auth and added tokens/hashes to the redaction list.

Swagger is at **`/docs`** (JSON at `/docs-json`) with a description naming santim and the TeleBirr format, tags per resource, a summary plus documented failures on every operation, and — since Day 61 — a bearer scheme instead of the API key. `openapi.json` is generated with `EXPORT_OPENAPI=1 npm run start` and committed. In `NODE_ENV=production` both `/docs` and `/docs-json` answer 404. The CLI plugin (`introspectComments: true`) turns DTO comments into request-body examples, so **Try it out** can place a real order. See `docs/day60-notes.md`.

## Day 61 — real users and JWT

The API key is gone: `ApiKeyGuard`, `DevUserMiddleware`, the dev routes, `API_KEY` and their tests/files were deleted. `JwtAuthGuard` is global, so **protected is the default** and `@Public()` is the deliberate exception (register, login, refresh, the menu GETs and the root route). `RolesGuard` is unchanged in code but now reads real roles from `JwtStrategy.validate()`, not a client header.

Generate two independent secrets and put them in `.env` (see `.env.example` — no values are committed):

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))" # JWT_ACCESS_SECRET
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))" # JWT_REFRESH_SECRET
npm run start
```

Registration returns the user without a hash; login and refresh return `{ accessToken, refreshToken }`. Access tokens live 15 minutes by default (`JWT_ACCESS_TTL` overrides) and carry `{ sub, email, roles }`. Refresh tokens live 7 days, carry only `{ sub }` as an application claim (plus standard `jti`/`iat`/`exp`/`iss`), are verified with a different secret, and are stored server-side as an argon2 hash — every refresh rotates them, so a replay is 401. Password hashes are computed with argon2id, never returned or logged. Seeded demo accounts are `almaz@example.com` (customer), `courier@example.com`, `kitchen@example.com` and `staff@example.com`; all use `AddisEats123!` and exist for local development only.

401 means the token is missing, expired, tampered or of the wrong kind; 403 means the user is known but lacks the `@Roles(...)` metadata on the route. `./auth-flow.sh` proves the whole lifecycle end to end (register, duplicate 409, login, public menu, protected orders, tampered 401, expiry 401, refresh, rotation, replay 401, `/auth/me`); `./check-logs.sh` proves no secret, token, password or phone is logged. `requests-d61.http` has the calls to try. See `docs/day61-notes.md`.

## Day 62 — authorization: roles, ownership and state

Day 61 answered *who are you?*; today answers *may you do this?* for **this order**, in **this state**. The six rules are written down in `rules.md` and enforced by one `OrderPolicy`, one `OrderPolicyGuard` and one `@CheckPolicy()` decorator — not six guard classes.

- `Order` now carries `customerId` and `courierId`; `User` carries an optional `restaurantId`, copied into the access token at login. Seeds: Almaz (customer 1), Dawit (customer 2), Courier (3), Kitchen (4, manages restaurant 1) and Staff (5). All use `AddisEats123!`.
- Guards run in declaration order: `JwtAuthGuard` → `RolesGuard` → `OrderPolicyGuard`. `@Roles('customer','staff')` on DELETE and `@Roles('courier','staff')` on PATCH decide the coarse answer; the policy decides ownership and state. `@CurrentOrder()` hands the already-loaded row to the handler, so it is not fetched twice.
- `GET /orders/:id` is guarded by `@CheckPolicy('read')`; `GET /orders` filters in `OrdersService.findAll` **before** paging, so `total` and `items` are both scoped to the caller.
- A stranger's order and a genuinely missing order return the same 404 body (`Order not found`); the true reason is logged. An action refused on a visible order is a 403. The decision is in `docs/api-standard.md`.
- `OrderAction` has an exhaustive `never` default: add `refund` without writing a rule and the build fails.

`./authz-matrix.sh` is the live proof. It parses its 24 expectations from `rules.md`, restarts the app for each of the four callers, and checks codes, per-caller collection totals and identical 404 messages. `npm test` adds six `OrderPolicy` specs (four refusals) plus guard tests; the e2e suite has ownership, filtering, role and state cases. `requests-d62.http` is the manual sequence. See `docs/day62-notes.md`.

## Day 63 — API security: transport, volume and payload

An OWASP API Top 10 audit of the work through Day 62, then the gaps closed:

- `helmet()` is first in the chain: HSTS, `X-Content-Type-Options`, `X-Frame-Options` and a CSP; no `X-Powered-By`. TLS itself is Module 7.
- CORS comes from `CORS_ORIGINS` (explicit list; never `*`), with methods, headers and a one-day preflight cache. `CORS_CREDENTIALS` stays off while tokens are Bearer, not cookies. `cors-test.html` shows what a browser — not curl — enforces.
- JSON/form bodies are limited by `BODY_LIMIT` (default `1mb`); an oversized body answers 413 in the normal five-field shape with a request id.
- Two throttlers: 300/minute globally and 5/15 minutes on login/refresh (3/hour on registration), keyed by IP and email for the credential routes. 429 carries `Retry-After` and the request id. `GET /api/v1/health` skips both throttlers. The `strict` throttler is opt-in because v6 binds named throttlers to every route by default.
- Mass assignment was already closed: the whitelist rejects `"roles"` and `AuthService.register` names every field it writes. Stored XSS output encoding belongs to the frontend; the API validates and stores the truth.

`npm test` is 32 unit tests, `npm run test:e2e` is 21 (headers, CORS, throttle, health, 413, mass assignment). `./attack.sh` runs eleven attacks against localhost only — ten pass and one is an honest skip — and records the findings, including the two bugs found, in `SECURITY.md`. `docs/day63-notes.md` covers the theory; `requests-d63.http` is the manual sequence.
