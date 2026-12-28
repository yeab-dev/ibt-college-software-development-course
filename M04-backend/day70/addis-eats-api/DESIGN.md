# Addis Eats — Design

## 1 Purpose and scope
A food-delivery API for Addis Ababa: restaurants, dishes, orders, customers, couriers, and kitchen staff. In scope: REST, authentication, ownership policies, uploads, mail, real-time, queues, AI triage, docs and verification. Out of scope: payment gateway integration, a real database (Module 5 replaces the repository implementations behind the existing interfaces), and a frontend.

## 2 Data model
```text
User 1 ────< Order                       customerId
User 1 ────< Order                       courierId   (two distinct links to User)
User 1 ──── 1 Restaurant                 restaurantId on a restaurant account
Restaurant 1 ────< Dish
Restaurant 1 ────< Order
Order 1 ────< OrderLine >──── 1 Dish     unitPriceSantim captured at order time
User 1 ────< SupportMessage
```
Invariants and where they live: money is integer santim (`orders.service.ts`); only legal status transitions are in `ALLOWED` (`orders.service.ts`); order lines must belong to the order's restaurant (`orders.service.ts`); ownership is a pure function in `OrderPolicy` (`src/orders/order.policy.ts`) also used by `OrdersGateway`; `UpdateDishDto` cannot carry `restaurantId`.

## 3 API contract
| Method | Path | Auth | Success | Failures |
|---|---|---|---|---|
| GET | `/health` | public | 200 | — |
| POST | `/auth/register` | public | 201 | 400, 409, 429 |
| POST | `/auth/login` | public | 200 | 400, 401, 429 |
| POST | `/auth/refresh` | public | 200 | 400, 401, 429 |
| GET | `/auth/me` | bearer | 200 | 401 |
| POST | `/auth/logout` | bearer | 204 | 401 |
| GET | `/restaurants` | public | 200 Page | 400 |
| GET | `/restaurants/by-area` | public | 200 | 400 |
| GET | `/restaurants/:id` | public | 200 | 400, 404 |
| GET | `/restaurants/:id/dishes` | public | 200 Page | 400, 404 |
| GET | `/restaurants/:id/orders` | bearer | 200 Page | 400, 401, 404 |
| POST | `/restaurants` | staff | 201 | 400, 401, 403 |
| POST | `/restaurants/:id/image` | restaurant(staff) | 200 | 400, 401, 404, 422 |
| GET | `/dishes` | public | 200 Page | 400 |
| GET | `/dishes/:id` | public | 200 | 400, 404 |
| POST | `/dishes` | restaurant, staff | 201 | 400, 401, 403, 404 |
| PATCH | `/dishes/:id` | restaurant(own), staff | 200 | 400, 401, 403, 404 |
| POST | `/dishes/:id/image` | restaurant(own), staff | 200 | 400, 401, 404, 422 |
| GET | `/orders` | bearer | 200 Page | 400, 401 |
| GET | `/orders/:id` | policy | 200 | 400, 401, 404 |
| POST | `/orders` | bearer | 201 | 400, 401, 404, 409 |
| PATCH | `/orders/:id/status` | courier/staff + policy | 200 | 400, 401, 403, 404, 409 |
| DELETE | `/orders/:id` | customer/staff + policy | 204 | 400, 401, 403, 404 |
| GET | `/support-messages` | bearer | 200 | 401 |
| POST | `/support-messages` | bearer | 201 | 400, 401 |

## 4 Architecture
```text
HTTP / Socket  ->  global guards (throttle, JWT, roles, policy)
               ->  controllers (DTOs, Swagger)
               ->  services (rules, repository interfaces)
               ->  EventEmitter2  ->  OrdersGateway / RestaurantsGateway (rooms)
                                ->  NotificationsListener -> BullMQ -> processors -> mailer
```
Module graph: `AppModule` composes feature modules plus global `StorageModule`, `MailModule`, `AiModule`, and `JobsModule`. `OrdersService` imports neither a gateway nor a queue.

## 5 Cross-cutting concerns
Auth: HS256 access token plus hashed rotating refresh token. Errors: one `AllExceptionsFilter` with `requestId`, `path`, `timestamp`. Logging: pino JSON with redaction of tokens, hashes, phones and emails; `requestId` flows into jobs. Config: Joi-validated `ConfigModule`. Rate limit: 300/min default, 5/15min on credentials (in-memory; noted in `GAPS.md`).

## 6 Decisions
- **D1 Santim, not birr** — integer arithmetic avoids float drift; formatting happens once in `formatEtb`.
- **D2 404, not 403, for a resource the caller may not see** — stops enumeration; a visible-but-forbidden resource returns 403.
- **D3 Policy separate from roles** — `OrderPolicy.can(user, action, order)` is reused by HTTP guards and `OrdersGateway`.
- **D4 Interfaces for storage, mail, AI and queue** — local/fake implementations keep the clean clone offline; Module 5 swaps implementations, not call sites.
- **D5 Events, not direct calls** — the service emits one fact; sockets push to rooms, jobs survive disconnection. `enqueue` catches Redis failure so a queue outage never fails an order.

## 7 Known divergences
None. Resolved items are struck through: ~~price captured at order time~~ (Day 72), ~~transition table~~ (Day 72), ~~Page<T> on every collection~~ (Day 72), ~~editable dishes~~ (Day 72), ~~logout clears refresh hash~~, ~~courier history~~ — deliberately not built, moved to `GAPS.md`.
