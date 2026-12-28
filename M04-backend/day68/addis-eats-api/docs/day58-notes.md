# Day 58 notes

## The one error body

`AllExceptionsFilter` is registered globally in `main.ts`. Every failure — Nest's own `HttpException`, a domain error, or an unexpected `TypeError` — answers with exactly:

```json
{
  "statusCode": 409,
  "message": "Cannot move an order from PENDING to DELIVERED",
  "path": "/api/v1/orders/1/status",
  "timestamp": "2026-11-24T09:52:33.806Z",
  "requestId": null
}
```

`requestId` is `null` until Day 59 installs `RequestIdMiddleware`; the field is already present so clients never see a shape change. Only 5xx is logged at error level. An unrecognised error's message is never returned: `TypeError('secret /path')` becomes `Internal server error` with the stack in the log only (proved in `all-exceptions.filter.spec.ts`).

## Where each kind of rule lives

| Rule | Place | Answer |
|---|---|---|
| TeleBirr phone format | `@IsTeleBirrNumber()` in `common/validators/` | 400 with the two accepted shapes in the message |
| Whole positive santim, max 10,000,000 | `@Validate(IsSantimConstraint)` | 400 naming the property |
| `scheduledFor` required and future when `isScheduled` | `@Validate(ScheduledNeedsTime)` on `scheduledFor` | 400 naming the field the client must fix |
| Restaurant exists / dish exists | `findOne` in the services | 404 |
| Restaurant is open | `RestaurantClosedError` | 409 |
| Dish belongs to the restaurant | `DishNotOnMenuError` | 409 |
| Status transition | `ALLOWED: Record<OrderStatus, readonly OrderStatus[]>` | 409 via `InvalidTransitionError` |

The cross-field validator uses `@ValidateIf`, not `@IsOptional()`: an absent `scheduledFor` must still be reported when `isScheduled` is true, and `@IsOptional()` would skip the whole rule.

## Guard order in `OrdersService.create()`

1. Existence: `restaurants.findOne(dto.restaurantId)` — 404 outranks everything.
2. State: `restaurant.isOpen` — 409.
3. Relationships: every line's dish exists and belongs to that restaurant — 404 then 409.
4. Work: price from the seeded dish prices, build `lines` with `unitPriceSantim`, compute `totalSantim`, and write.

`totalSantim` is declared on the DTO only so a client-supplied amount gets the santim validation message. The service ignores that value and prices the order itself, so nobody can order Kitfo for one santim.

## Twelve bad requests

`bad-requests/run-all.sh` posts all twelve bodies and checks the code, the message fragment, and the exact five keys on every response. `bad-requests/expected.md` is the reference. Result: 12 passed, 0 failed.

## Why 409 rather than 400 here

A `PATCH` with `status: DELIVERED` is well-formed and `DELIVERED` is a real member of `OrderStatus`. The request is fine; the *current state* of the order refuses it. A 409 tells the client to re-read the order rather than retry the same call forever.
