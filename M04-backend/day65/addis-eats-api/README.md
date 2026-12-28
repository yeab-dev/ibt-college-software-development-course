# Addis Eats API — Module 04 Capstone

Food delivery for Addis Ababa. NestJS 12 + TypeScript, 14 coherent routes, four roles, one domain. Money is stored as **integer santim** (35000 = ETB 350.00).

## Run from a clean clone

Requires **Node 22+** and **Docker** (for Redis).

```bash
git clone <url> && cd addis-eats-api
cp .env.example .env          # fill in the two 32+ char JWT secrets
docker compose up -d redis
npm ci
npm run build
npm run seed                  # idempotent — safe to run twice
npm run start:prod &          # or npm run start:dev
```

API: `http://localhost:3000/api/v1` · Swagger: `http://localhost:3000/docs` · Live socket demo: `http://localhost:3000/live.html`

> `.env.example` lists every variable with no real secrets. `MAIL_DRIVER=console` writes mail to `./tmp/mail`, so no SMTP server is needed. `AI_DRIVER=fake` needs no OpenAI key. Redis is the only external service; if it is down, orders still succeed and queue errors are logged as warnings.

## Demo accounts

Password for all five: `AddisEats123!`

| Email | Role | Owns |
|---|---|---|
| `almaz@example.com` | customer | orders 1, 5, 9, 13 |
| `dawit@example.com` | customer | orders 2, 6, 10, 14 |
| `courier@example.com` | courier | assigned to 2, 3, 10 |
| `kitchen@example.com` | restaurant | restaurant 1 |
| `staff@example.com` | staff | everything |

Login: `curl -s -X POST http://localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' -d '{"email":"almaz@example.com","password":"AddisEats123!"}'`

## Verify

```bash
npm run test                  # unit specs
npm run test:api              # Newman collection + HTML report, 89 assertions (uses the committed example environment)
./scripts/authz-matrix.sh     # 45 cells, 0 FAIL
./scripts/attack.sh           # 13 attacks, 0 FAIL
```

## What is where

`README.md` (run it) · `DESIGN.md` (why) · `GAPS.md` (what is missing) · `SECURITY.md` (dated audits) · `AUDIT.md` (counts) · `demo.md` (eight-step script) · `REFLECTION.md` · `openapi.json` (committed contract) · `postman/` · `scripts/` · `docs/` · `src/`.
