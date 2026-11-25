# Day 63 — Harden and attack Addis Eats

**Rule for the day:** every request below was made against `127.0.0.1` on my own
machine, with secrets generated inside `attack.sh` for the lifetime of one run.
Nothing was sent to a classmate, a deployed URL or any other system.

Run it with:

```bash
npm run build
./attack.sh
```

The script starts `dist/main.js` with `NODE_ENV=production`, random JWT secrets,
an explicit CORS allow-list and `LOG_LEVEL=silent`, waits for `/api/v1/health`,
runs the attacks and removes its temporary files on exit.

## Findings — what actually happened

| # | Attack | Item | Expected | Actually happened | Result |
|---:|---|---|---|---|---|
| 1 | `GET /orders/1..20` with Almaz's real token (16 strangers, 4 her own) | API1 | 404 for every stranger | 16 × 404; her own 4 returned 200 | PASS |
| 2 | Register with `"roles": ["staff"]` | API3 | 400 naming `roles` | 400, message names `roles` | PASS |
| 3 | Six wrong logins for `dawit@example.com` | API6 | 429 with `Retry-After` | 401 × 5, then 429 with `Retry-After` (~15 min) and requestId | PASS |
| 4 | 5 MB JSON body | API4 | 413 | 413, five-field body, no stack | PASS |
| 5 | `DELETE /orders/9` as its owner | API5 | 403 | 403 — visible order, illegal action | PASS |
| 6 | `GET /orders` with no token | API2 | 401 | 401 | PASS |
| 7 | `GET /orders` with a token expired one second ago | API2 | 401 | 401 | PASS |
| 8 | `GET /docs` with `NODE_ENV=production` | API8/API9 | 404 | 404 | PASS |
| 9 | `OPTIONS /orders` preflight from `https://evil.example` | API8 | not allowed | no `Access-Control-Allow-Origin`; the named origin gets its header | PASS |
| 10 | Force a 500 and read the body | API8 | no stack trace | **Not reproduced over HTTP** — no public route deliberately throws; the filter's unit test asserts the generic body | SKIP |
| 11 | Login with `{"email":{"$gt":""}}` (my extra attack) | API3 | 400 | 400 — `@IsEmail()` never lets the object reach the service | PASS |

Final run: **PASS=10, FAIL=0, SKIP=1**.

## What surprised me, and what changed

1. **The strict limit was limiting everything.** My first run returned
   `401 401 401 401 429` for attack 1: with `@nestjs/throttler` v6, both named
   throttlers bind to every route unless a route opts in. A fifth menu read was
   refused, which the checkpoint "400 reads in a minute is still fine" would
   have caught as a broken API. Fixed with a `skipIf` on `strict` that checks
   for the `@Throttle({ strict: ... })` metadata, and an e2e regression test
   that makes 20 ordinary reads. This was the valuable bug of the day.
2. **A 413 escaped the API's error shape.** `express.json()` throws a plain
   `entity.too.large` error from middleware that runs before Nest's router,
   so the first version answered with Express's own `request entity too large`
   and no `requestId`. Added `bodyLimitErrorHandler` to hand it to Nest as a
   `PayloadTooLargeException`; the response now carries the same five fields,
   including a generated request id, as every other error.
3. **`@SkipThrottle()` alone did not skip everything.** The no-argument form
   skips only the `default` throttler in v6. `/health` now passes
   `{ default: true, strict: true }` and survives 305 consecutive polls in the
   e2e test.
4. **One expectation in the deck does not hold with the stated limit.** A
   global 300/minute limit refuses request 301, so "400 restaurant reads in a
   minute is fine" cannot also be true. I kept the explicit requirement
   (300/minute) and verified 20 plain reads plus 305 health checks instead of
   pretending 400 reads passed.
5. Attack 1's first FAIL was my comparison string (`16x 404` versus
   `16 x 404`), not an API failure — corrected in `attack.sh`.

## Controls added today

- `helmet()` first in the middleware chain: HSTS, `X-Content-Type-Options`,
  `X-Frame-Options` and a CSP; `X-Powered-By` removed from every response.
- CORS from `CORS_ORIGINS`, an explicit list: named methods and headers,
  `maxAge: 86400`, credentials off because Bearer tokens do not use cookies.
- `BODY_LIMIT` (default `1mb`) on JSON and form bodies, with a 413 in the
  standard error shape.
- Global 300/minute and opt-in strict 5/15-minute throttlers, keyed by IP for
  general traffic and by IP + email for login and registration. 429 carries
  `Retry-After`, `X-RateLimit-*` and the request id.
- `/api/v1/health` skips both throttlers.
- Mass assignment was already closed on Day 58 and 61: `forbidNonWhitelisted`
  rejects undeclared fields, and `AuthService.register` names the fields it
  writes instead of spreading the body. Attack 2 proves both layers.

## Honest gaps

- Throttler counters are in memory: three instances would give three separate
  budgets. Redis is Module 7.
- No certificate is terminated here; HSTS and the rest of Days 61–62 assume
  TLS. Let's Encrypt and a reverse proxy are Module 7.
- A determined, funded attacker is outside the scope of one afternoon.
- `/docs` is hidden by `NODE_ENV=production`, but a forgotten route is still a
  risk; regenerate `openapi.json` after adding endpoints so the inventory is
  derived from code rather than memory.
