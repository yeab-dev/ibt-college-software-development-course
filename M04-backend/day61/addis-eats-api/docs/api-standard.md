# Addis Eats API standard

## Naming

- Paths are lower-case plural nouns, hyphenated when needed. Verbs live in the HTTP method, not the path.
- The id identifies a member and nothing else: `/orders/4821`, never `/orders/get/4821`.
- Nesting goes at most two levels and only to show belonging: `/restaurants/1/dishes`.
- No file extensions, no trailing slashes, and no filters in the path.
- Day 57 renames, recorded as required by the audit:
  - `GET /restaurants/open` → `GET /restaurants?isOpen=true` — it was a filter wearing a path.
  - `GET /orders/pending` → `GET /orders?status=PENDING` — it was a view of one collection.
  - `PATCH /orders/:id/status` was kept: it names the one field whose transition has rules, so it is a sub-action, not a filter.

## Versioning

- URI versioning. The whole surface moves together: `/api/v1/...`.
- Nest uses `defaultVersion: '1'`; controllers carry no individual `@Version()` decorator.
- Unversioned paths (`/api/restaurants`) answer 404. A new version is a new supported surface, not a rename.

## Methods

- `GET` is safe, `PATCH` changes part of a member, `DELETE` is idempotent.
- `POST` creates and returns `201` with a `Location` header pointing at the new member.
- `DELETE` returns `204` with an empty body; calling it twice returns `204` twice.
- `PUT` is not used: clients never hold a whole representation.

## Responses

- Collections are `{ items, total, limit, offset }` (`Page<T>`). `total` is the count after filtering, before paging.
- Members are the bare object, not wrapped.
- Errors carry exactly five fields: `{ statusCode, message, path, timestamp, requestId }`. No stack trace and no `error` field. Unrecognised errors become a generic 500 and their detail goes to the log only.
- Every response, success or failure, carries an `x-request-id` header. If the caller supplies one it is echoed unchanged; otherwise the server generates a UUID. The same value appears in `requestId` on error bodies. Quote it when reporting a problem.
- Members stay bare and collections stay `Page<T>`. There is no `{ data, … }` envelope: adding one now would break the shape published on Day 57.

## Access and limits

- Protected routes require `Authorization: Bearer <accessToken>` from `POST /auth/login`. Authentication is the default (`JwtAuthGuard` is global); `@Public()` is the explicit opt-out for register, login, refresh and the menu GETs. A missing, expired, tampered or wrong-secret token is **401**; no body detail distinguishes those cases.
- Routes marked `@Roles(...)` additionally require a matching role on the request. A caller who authenticated but lacks the role gets **403**. Roles come from the signed access token via `JwtStrategy.validate()` — never from a client-supplied header. 401 means *who are you?*; 403 means *I know who you are, but not for this*.
- `POST /auth/refresh` accepts only a refresh token signed with `JWT_REFRESH_SECRET`. Every successful refresh rotates it: the old token is rejected on replay. Access tokens are short-lived (15 minutes by default, `JWT_ACCESS_TTL` overrides); refresh tokens last 7 days and carry only `sub` as an application claim (plus standard `jti`/`iat`/`exp`/`iss`).
- A handler that has not answered within five seconds is cut off with 408. The work may continue server-side, so only safe reads should sit behind the timeout.
- `GET /restaurants/by-area?area=bole` is the one route with a single-argument pipe: `bole` and `BOLE` are normalised to `Bole`; `adama` is a 400 naming the parameter. The comma-separated `?area=` filter on `GET /restaurants` stays as documented below.

## Documentation and logs

- The authoritative, machine-readable contract is `openapi.json`, generated from the code. `/docs` renders it and `/docs-json` serves the same document. Neither path exists in production.
- Every documented operation has a summary and at least one documented 4xx response; DTO fields carry `@example` values so a reader can place an order through Try it out.
- `authorization`, password, password hash, refresh token and phone paths are censored to `[redacted]` in every log line. No response or log contains a hash, a secret or a token. The request id is a top-level `requestId` on the service, interceptor and completion lines of one request. `LOG_LEVEL` controls verbosity; pretty output is development-only.
- Swagger declares one bearer scheme, not a global security requirement, so `@Public()` operations stay usable from the page. Protected operations are marked individually; click **Authorize** and paste the access token from login.

## Query controls (reserved)

Reserved structural names — **no resource field may use them**: `sort`, `fields`, `q`, `limit`, `offset`, `after`.

- Equality is the bare field: `?status=PENDING`. Several values share one key, comma-separated: `?status=PENDING,PREPARING`, `?area=Bole,Kazanchis`.
- Sorting uses a leading minus for descending: `?sort=-totalSantim`. The first key wins ties.
- `?fields=id,name,area` returns a sparse representation. Supported today on `GET /restaurants`; other collections will follow the same rule when added.
- `?limit=` is capped at 50 (default 20) and `?offset=` starts at 0.
- `?q=` and `?after=` are reserved for search and cursor paging and are not implemented yet.

## Status codes

| Situation | Code |
|---|---|
| Successful read | 200 |
| Create | 201 + `Location` |
| Delete (first and subsequent calls) | 204, empty body |
| Validation / format failure | 400, naming the offending field (including `lines.0.dishId`) |
| Missing API key | 401 — authenticate and try again |
| Wrong API key, or a role the caller does not hold | 403 — known and refused, do not retry |
| Handler slower than five seconds | 408 Request Timeout |
| Unknown resource | 404 — for a stranger's resource, Day 62 will choose 404 over 403 deliberately |
| Valid request, current state refuses it (closed restaurant, dish off menu, illegal status transition) | 409 — the client must re-read, not retry |
| Unexpected failure | 500 with `Internal server error`; detail in the log only |
