# Eight-step demonstration (8–10 minutes)

1. `npm run seed && npm run start:prod` — "From nothing, one command." Proves seed idempotency and startup.
2. Log in as Almaz and decode the JWT (`jwt.io` or `node -e` base64 decode) — "Signed, not encrypted."
3. `POST /api/v1/orders` as Almaz; show the `order created` log line and its `requestId` — "One line, with a duration."
4. `GET /api/v1/orders/1` with Dawit's token → `404` — "Not 403, and here is why: enumeration."
5. `POST /api/v1/restaurants/1/image` with `shell.php` renamed to `.jpg` → `422` — "The bytes, not the name."
6. `PATCH /api/v1/dishes/1` as kitchen; the tablet browser on `/live.html` sees `dish.updated` — "Only that restaurant's room."
7. Show `./tmp/mail` and the `job queued` / `job completed` log lines sharing the same `requestId` — "Off the request path."
8. `npm run test:api` → "89 assertions, exit 0. And it stays working."

If Redis is not running: start it (`docker compose up -d redis`), keep talking, re-run the failing step. If a step will not work: skip it, note why, return if time permits. Fallback: show `/docs`, `openapi.json`, the last green Newman report, and `DESIGN.md`.
