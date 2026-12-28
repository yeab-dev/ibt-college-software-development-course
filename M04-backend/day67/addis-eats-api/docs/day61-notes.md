# Day 61 notes — real users, real tokens, scaffolding deleted

The API key proved that a guard can gate a route. It cannot tell one customer from another, so `req.user` was a stub and every caller looked the same. Day 61 replaces it with accounts and signed tokens.

## 1 · The ideas, stated precisely

- **Authentication** answers *who are you?* — credentials in, a verified identity on `req.user`. **Authorisation** answers *may you do this?* — `RolesGuard` compares `req.user.roles` with `@Roles(...)`. Authentication runs first because authorisation is meaningless without an identity.
- A **server-side session** keeps state on the server and gives the browser an opaque id: revocation is easy, but every node must share the store. A **stateless JWT** carries its claims in the token: any node can verify it with the same secret, but a stolen token works until it expires and role changes are not visible until the next token.
- A JWT has three Base64URL parts: `header.payload.signature`. The payload is **signed, not encrypted** — anyone holding the token can read `{ sub, email, roles }`. Only the secret makes the signature unforgeable, so no password, hash or secret belongs in the payload.
- Passwords are hashed with **argon2id**, a deliberately slow, memory-hard function. A fast hash (or plain text) turns one database leak into thousands of cracked accounts. Login verifies against the hash; the plain password is never stored or returned.
- One token lasting 15 minutes is safe but miserable; one lasting 30 days is convenient but catastrophic if stolen. Two tokens resolve it: the short-lived **access token** travels on every request; the long-lived **refresh token** is sent only to `/auth/refresh`. A browser should keep it in a `Secure`, `HttpOnly`, `SameSite` cookie; a mobile app should use the platform keystore. Do not put either token in `localStorage` — any script on the page can read it. This course API returns tokens in the JSON body so the flow is visible; a production client must choose safer storage.

## 2 · What was built

| Piece | File | Decision |
|---|---|---|
| `User` | `src/users/users.types.ts` | `passwordHash` and `refreshHash` stay in the repository; `toUserDto()` is the only route to a response body. |
| Repository | `src/users/users.repository.ts` | In-memory behind `UserRepository`; Module 5 can swap in PostgreSQL without touching auth. |
| Seeding | `src/users/users.seed.ts` | Four demo users (customer, courier, restaurant, staff) hashed **at startup** with `DEMO_PASSWORD`. A committed hash of a known password is no protection. |
| `AuthService` | `src/auth/auth.service.ts` | register → hash + 201 user; login → verify + tokens; refresh → verify with the refresh secret, compare the stored hash, then rotate. |
| Tokens | `src/auth/auth.service.ts` | Access: `{ sub, email, roles }`, 15m (`JWT_ACCESS_TTL` overrides), `JWT_ACCESS_SECRET`. Refresh: `{ sub }` plus standard claims (`jti`, `iat`, `exp`, `iss`), 7d, `JWT_REFRESH_SECRET`. Both signed with `issuer: 'addis-eats'` and verified with `algorithms: ['HS256']`. |
| Strategy | `src/auth/strategies/jwt.strategy.ts` | `passport-jwt` extracts the bearer token and returns `{ id, email, roles }`; that return value **is** `req.user`, so `RolesGuard` needed no change. |
| Guard | `src/auth/guards/jwt-auth.guard.ts` | Global. `@Public()` sets `IS_PUBLIC` metadata; the guard bypasses only those handlers. |
| Swagger | `src/swagger.setup.ts` | `addBearerAuth(..., 'bearer')` registers the scheme; each protected operation has `@ApiBearerAuth('bearer')`. No global `security`, or the public menu would look unusable from `/docs`. |

Two different secrets mean an access token cannot be passed off as a refresh token. Both come from `ConfigService.getOrThrow()` — the app fails fast if either is absent. `.env.example` lists names with **empty values**; `.gitignore` ignores `.env` and `.env.*`. No secret appears in the commit.

### Rotation and the one piece of state

Login and refresh both call `issueTokens`, which hashes the new refresh token with argon2 and writes it to `user.refreshHash`. Each token gets a random standard `jti`: `iat`/`exp` only have second precision, so without it a login and a refresh in the same second would be byte-identical. The refresh token still carries no roles or email — only `sub` plus bookkeeping claims. Refresh verifies the presented token in two steps: signature/expiry with the refresh secret, then `argon2.verify` against that stored hash. Storing a hash means a leaked user table contains no usable credentials. Replacing the hash invalidates the presented token — a replay is 401 — and gives the caller a fresh pair. Clearing the hash is a working logout. Roles live in the access token, so a role change will not be reflected until that token expires; a production system would either keep roles server-side or add a revocation list.

### 401 vs 403

A **missing, expired, tampered or wrong-kind token is 401** — the server cannot establish who is calling, and it deliberately gives no detail that would help an attacker. A **known user lacking `@Roles(...)` is 403** — authentication succeeded, authorisation did not. `@Public()` is an explicit per-handler decision, not a default: register, login, refresh, the menu GETs and the root route opt out because a caller cannot have a token before they can get one. Orders, restaurant creation and dish creation are protected; `@Roles('staff')` guards restaurant creation and `@Roles('restaurant', 'staff')` guards dish creation so the roles from the token are exercised, not merely present.

### What was deleted

`ApiKeyGuard`, `DevUserMiddleware`, `DevController`, `src/dev/`, the debug routes, `API_KEY` from config and `.env.example`, `x-user-roles`, the Day 59/60 `.http` files and the API-key e2e cases. Grep for `ApiKeyGuard` in `src/` returns nothing. Logging now redacts `authorization`, `password`, `passwordHash`, `refreshHash`, `refreshToken` and phone fields; login and refresh return **200**, registration returns **201**.

## 3 · Verification

- `npm run build`, `npm test` (20), `npm run lint`, `npm run test:e2e` (9).
- `./auth-flow.sh` — 20 checks: register, no hash in either response, duplicate 409, one message for both login failures, token pair, public menu, protected orders, forged payload 401, expired token 401, refresh, rotation, replay 401, access-token-as-refresh 401, `/auth/me`, no raw secret in the log, all log lines JSON. It generates both secrets at runtime and refuses to start if a server already holds port 3000. The live flow uses `JWT_ACCESS_TTL=10s` so timing cannot make it flaky; the expiry case signs an already-expired token with the same secret and issuer.
- `./check-logs.sh` — registers a user, logs in, sends a bearer token plus a TeleBirr phone, and fails on any raw token/secret/password in the log, any non-JSON line, a missing `[redacted]` header, or request lines that do not share `requestId`.
- `openapi.json` regenerated with `EXPORT_OPENAPI=1 JWT_ACCESS_SECRET=<random> JWT_REFRESH_SECRET=<random> node dist/main.js`: 14 paths, 18 operations, bearer scheme present, no global security, public operations unmarked.
- `bad-requests/run-all.sh` — 12/12 with `TOKEN=<accessToken>` instead of `API_KEY`; the Day 58 error contract survived the new gate.
- `requests-d61.http` has the manual sequence, including the expiry and replay cases.
