# Twelve bad requests — expected answers

Every response has exactly these five fields: `statusCode`, `message`, `path`, `timestamp`, `requestId`. No stack trace appears at any status.

| # | File | Method / path | Code | Message fragment |
|---|---|---|---|---|
| 1 | `01-bad-phone.json` | POST `/orders` | 400 | `phone must be a TeleBirr number` |
| 2 | `02-fractional-santim.json` | POST `/orders` | 400 | `must be a whole number of santim` |
| 3 | `03-negative-santim.json` | POST `/orders` | 400 | `must be a whole number of santim` |
| 4 | `04-empty-lines.json` | POST `/orders` | 400 | `lines should not be empty` |
| 5 | `05-nested-missing-dish.json` | POST `/orders` | 400 | `lines.0.dishId` |
| 6 | `06-unknown-field.json` | POST `/orders` | 400 | `property isAdmin should not exist` |
| 7 | `07-bad-area.json` | POST `/orders` | 400 | `area must be one of` |
| 8 | `08-closed-restaurant.json` | POST `/orders` | 409 | `Restaurant 3 is closed` |
| 9 | `09-dish-not-on-menu.json` | POST `/orders` | 409 | `Dish 7 is not on the menu of restaurant 1` |
| 10 | `10-unknown-dish.json` | POST `/orders` | 404 | `Dish 999 not found` |
| 11 | `11-illegal-transition.json` | PATCH `/orders/1/status` | 409 | `Cannot move an order from PENDING to DELIVERED` |
| 12 | `12-scheduled-without-time.json` | POST `/orders` | 400 | `scheduledFor must be a future time when isScheduled is true` |

The four sections being exercised: 1–7 format/nested/whitelist validation at the pipe; 8–10 business rules in the service; 11 the state invariant; 12 the cross-field DTO rule.

Log in first, then run with `TOKEN=<accessToken> ./bad-requests/run-all.sh` while the API is listening on port 3000. Day 62 also needs a second token: row 11 targets `PATCH /orders/:id/status`, which now requires the `courier` or `staff` role, so use a staff token for it:

```bash
curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"almaz@example.com","password":"AddisEats123!"}'
export TOKEN='<accessToken from the response>'
curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"staff@example.com","password":"AddisEats123!"}'
export STAFF_TOKEN='<accessToken from the second response>'
./bad-requests/run-all.sh
```

Day 61's global `JwtAuthGuard` refuses requests without `Authorization: Bearer <accessToken>`, so the checker now sends it; without it every row would be 401. `requestId` is populated by `RequestIdMiddleware` from Day 59 rather than null. The validation and business rules under test are unchanged by authentication: the token only gets the request through the gate.
