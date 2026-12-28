# Day 62 — the authorization rules

`authz-matrix.sh` reads the two tables under **Matrix expectations** and
**Collection expectations** from this file, so the script cannot drift from
the document. It runs every call four times, once per caller, with a fresh
server each time so the DELETE and PATCH calls cannot affect later callers.

## The six rules from slide 16

| Rule | Role? | Owner? | State? | Guard alone? |
|---|---|---|---|---|
| Staff may read any order | Yes | No | No | Yes |
| A customer reads their own order | Yes | Yes | No | Yes |
| A customer cancels their own — only while PENDING | Yes | Yes | Yes | No |
| A courier updates status — only orders assigned to them | Yes | Yes | No | Yes |
| A courier may only move ON_THE_WAY → DELIVERED | Yes | Yes | Yes | No |
| A restaurant edits dishes — only on its own menu | Yes | Yes | No | Yes |

The last row is the Day 63 homework (`DishPolicy`); the first five are
implemented by `OrderPolicy`. The state machine in `OrdersService` still owns
"is this transition legal?" — the policy adds "may this caller attempt it?"
and returns 409 only when both answers are yes.

## Callers

Seeded with `DEMO_PASSWORD` (`AddisEats123!`) in `src/users/users.seed.ts`.

| Column | Email | Roles |
|---|---|---|
| Almaz | almaz@example.com | customer, id 1, owns orders 1, 5, 9, 13 |
| Dawit | dawit@example.com | customer, id 2, owns orders 2, 6, 10, 14 |
| Courier | courier@example.com | courier, id 3, assigned orders 2, 3, 10 |
| Staff | staff@example.com | staff, id 5, bypasses the policy |

## Matrix expectations

The call cell is `METHOD /path` plus an optional `body=<json>` for PATCH.
Codes are the entire contract checked by the script.

| # | Call | Almaz | Dawit | Courier | Staff | Rule |
|---:|---|---:|---:|---:|---:|---|
| 1 | GET /orders/1 | 200 | 404 | 404 | 200 | Own order 200; strangers and unassigned couriers 404; staff bypass |
| 2 | GET /orders/2 | 404 | 200 | 200 | 200 | Dawit owns it, Courier is assigned to it, staff bypasses |
| 3 | GET /orders | 200 | 200 | 200 | 200 | Collections filter before counting (see below) |
| 4 | DELETE /orders/1 | 204 | 404 | 403 | 204 | `@Roles('customer','staff')` then cancel policy: owner + PENDING |
| 5 | PATCH /orders/3/status body={"status":"DELIVERED"} | 403 | 403 | 200 | 200 | `@Roles('courier','staff')`, then assignment and state |
| 6 | GET /orders/9999 | 404 | 404 | 404 | 404 | A genuine miss is the same 404 as call 2's hidden order |

## Collection expectations

Checked on call 3 before any mutation in that run.

| User | total | every item |
|---|---:|---|
| almaz@example.com | 4 | customerId=1 |
| dawit@example.com | 4 | customerId=2 |
| courier@example.com | 3 | courierId=3 |
| staff@example.com | 14 | all |

## 403 vs 404

- **404** for a resource the caller has no right to *read*. `Order 1` (hidden)
  and `Order 9999` (missing) answer the same body: status 404, message
  `Order not found`, five fields. The real reason goes to the server log as
  `403: user <id> attempted <action> on order <id>`.
- **403** for an action the caller may not perform on a resource they *can*
  read: cancelling an `ON_THE_WAY` order they own, or a courier trying to
  DELETE an order they are assigned to (the latter is stopped by `@Roles`).
- A missing, expired or tampered token is **401** and runs before either.

The choice is recorded in `docs/api-standard.md`; do not make different
resources disagree about it.
