# Day 59 notes — the `common/` folder

Six cross-cutting concerns now live in `common/`. Not one line of cross-cutting logic was added to a handler: controllers still only parse arguments and call services.

## The request, end to end

| # | Stage | Component | What it does |
|---|---|---|---|
| 1 | middleware | `RequestIdMiddleware` | honours `x-request-id` or generates a UUID; sets it on both `req.headers` and the response |
| 1 | middleware | `DevUserMiddleware` | **temporary** — reads `x-user-roles` into `req.user` so roles can be tested before JWT |
| 2 | guard | `ApiKeyGuard` | missing key → 401, wrong key → 403, read from `ConfigService` |
| 2 | guard | `RolesGuard` | reads `@Roles()` with `getAllAndOverride([handler, class])` |
| 3 | interceptor | `LoggingInterceptor` | starts the clock; outer because it is registered first |
| 4 | pipe | `ParseAreaPipe` | bound to one query argument on one route; `bole`/`BOLE` → `Bole`, `adama` → 400 |
| 5 | handler | controller + service | unchanged business logic |
| 6 | interceptor | `LoggingInterceptor` | logs method, URL, `Controller.method`, outcome, duration and request id |
| 7 | filter | `AllExceptionsFilter` | the same five-field body as Day 58, now with a real `requestId` |

`TimeoutInterceptor` sits inside `LoggingInterceptor` (`timeout(5000)` → `RequestTimeoutException` → 408), so the logged duration is what the client actually waited.

## Why each concern went where it went

| Concern | Chosen | Because |
|---|---|---|
| Correlation id | middleware | True of every request; needs no route, metadata or DTO |
| API key | guard | Must reject before any parsing; throws a message-bearing 401/403 |
| Roles | guard | Needs `ExecutionContext` to read `@Roles()` metadata off the route |
| Request log + duration | interceptor | Only stage 3/6 sees both the handler and the response |
| Give up after five seconds | interceptor | It wraps the call it is timing |
| Area normalisation | pipe | One argument, shape only, no store lookup |

Guards run before pipes on purpose: validating a body allocates objects and runs every decorator, which is wasted work and a wider attack surface for a caller who is about to be refused.

A response envelope was considered and deliberately **not** added. `docs/api-standard.md` already promises bare members and `Page<T>` collections; wrapping them now would be a breaking change. `map` is the right operator when a project decides on an envelope *before* it has clients.

## Configuration and temporary scaffolding

- `ConfigModule.forRoot({ isGlobal: true })` makes `API_KEY` available to `ApiKeyGuard`. Copy `.env.example` to `.env` and set a value before starting the API; no key is committed.
- `ApiKeyGuard` and `DevUserMiddleware` are scaffolding for teaching guards. **Day 61 deletes both**, along with `API_KEY`, when `JwtAuthGuard` supplies a real `req.user`. `RolesGuard` keeps working unchanged because it only reads `req.user`.
- `DevController` and `SlowService` are registered only when `NODE_ENV !== 'production'`. `GET /debug/slow?ms=6000` proves the 408; `GET /debug/staff` proves `@Roles('staff')`. Neither route exists in production.
- A timeout stops the *waiting*, not the work: a six-second handler keeps running after the 408. It is safe on reads; a write behind a timeout needs an idempotency key.

## Proof

`requests-d59.http` has twelve calls. `npm run test:e2e` covers the same twelve behaviours, including the 408. `bad-requests/run-all.sh` still passes 12/12 once it sends `x-api-key`, showing Day 58's error contract survived the new global gate.

One nuance worth knowing: a request refused by a guard never reaches an interceptor, so it produces no `HTTP …` duration line. That is Nest's ordering, not a missing logger. The filter logs 5xx with the full detail; 401/403 are answered with an actionable message and a request id.
