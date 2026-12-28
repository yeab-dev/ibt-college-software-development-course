# Day 56 notes

## Response shape decision (also recorded in README)

- Collections are enveloped: `{ items, total, limit, offset }` (`Page<T>`).
- Members are bare objects.
- Errors keep Nest's shape: `{ statusCode, message, error }`.

## Route table

| Route | Handler | Notes |
|---|---|---|
| `GET /api/restaurants` | `RestaurantsController.findAll` | `?area=&isOpen=&limit=&offset=&sort=` |
| `GET /api/restaurants/open` | `findOpen` | Static route declared above `/:id` |
| `GET /api/restaurants/:id/dishes` | `findDishes` | Parent validated first; cross-module `DishesService` |
| `GET /api/restaurants/:id/orders` | `findOrders` | Parent validated first; cross-module `OrdersService` |
| `GET /api/restaurants/:id` | `findOne` | 404 for unknown id |
| `POST /api/restaurants` | `create` | 201 |
| `GET /api/dishes` | `DishesController.findAll` | `?restaurantId=&limit=&offset=` |
| `GET /api/dishes/:id` | `findOne` | 404 for unknown id |
| `POST /api/dishes` | `create` | 404 if parent restaurant is unknown |
| `GET /api/orders` | `OrdersController.findAll` | `?status=&area=&limit=&offset=&sort=` |
| `GET /api/orders/pending` | `findPending` | Static route above `/:id` |
| `GET /api/orders/:id` | `findOne` | 404 for unknown id |
| `POST /api/orders` | `create` | 201; `totalSantim` starts at 0 |
| `PATCH /api/orders/:id/status` | `updateStatus` | Status validated against `OrderStatus` |
| `DELETE /api/orders/:id` | `remove` | 204, empty body |

## Deliberate route-order break

Moving `@Get('pending')` below `@Get(':id')` makes `/api/orders/pending` hit `findOne('pending')`, producing `400 Validation failed (numeric string is expected)` instead of the pending list. The message points at the parameter type, not at the route ordering — which is why the startup route table is the source of truth.
