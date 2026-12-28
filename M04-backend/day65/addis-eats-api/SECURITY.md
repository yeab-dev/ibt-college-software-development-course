# Security audit log

## 2026-12-21 — Days 61–65 baseline and Day 73 regression re-run
Thirteen attacks re-run against the integrated capstone via `./scripts/attack.sh`; `./scripts/authz-matrix.sh` checks 45 role/route cells.
Regression found: `PATCH /dishes/:id` initially accepted `restaurantId`, which would have let a kitchen move a dish to another menu. Fixed by `UpdateDishDto` without `restaurantId` plus `forbidNonWhitelisted` (Attack 12). Second finding: `GET /restaurants/:id/dishes` on unknown ids needed a 404 for every id, not a 500 (Attack 13).
Controls verified: global JWT guard, `@Roles` + `@CheckPolicy`, `OrderPolicy` shared with sockets, 404 non-disclosure for cross-tenant reads, magic-byte image checks, Helmet headers, explicit CORS origins, redacted structured logs, throttled credential routes, handshake-token socket auth, policy-checked order rooms, room-scoped dish updates.
Result: 13 attacks 0 FAIL, 45 matrix cells 0 FAIL.

## 2026-12-22 — Day 74 final verification
Redaction re-checked on job payloads and event data: no token, hash, phone or full email in logs (`maskEmail` on all mail lines). Swagger disabled in production. No new attack regressions.
