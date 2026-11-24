# Day 55 — status codes

Money is in santim. Unknown fields are stripped by the global `ValidationPipe` (`whitelist: true`, `transform: true`), not rejected.

| Endpoint | Success | Failure codes |
|---|---|---|
| `GET /api/restaurants` | 200 — array, optionally filtered by `?area=` | 200 with `[]` for an unknown area (the query is not validated until Day 56) |
| `GET /api/restaurants/open` | 200 — only open restaurants | — |
| `GET /api/restaurants/:id` | 200 — one restaurant | 400 if `id` is not an integer (`ParseIntPipe`); 404 if the id does not exist |
| `POST /api/restaurants` | 201 — created record | 400 for a missing/invalid `name`, an `area` outside `AREAS`, or a non-boolean `isOpen`; 500 for an unexpected error |
| `GET /api/dishes` | 200 — array, optionally filtered by `?restaurantId=` | 400 if `restaurantId` is not an integer |
| `GET /api/dishes/:id` | 200 — one dish | 400 for a non-integer id; 404 if the dish does not exist |
| `POST /api/dishes` | 201 — created dish | 400 for validation failures; **404 if `restaurantId` does not exist**; 500 for an unexpected error |

## Decision: unknown `restaurantId` on dish create → 404

A dish is a sub-resource of a restaurant. Creating it under a parent that does not exist is asking for a resource that cannot be addressed, so 404 is the honest answer. `DishesService.create()` calls `RestaurantsService.findOne()` first; its `RestaurantNotFoundError` is translated by `DomainErrorFilter` into a 404 body with `statusCode` and `message` only.

A 422 would say "I understood the request but the content is semantically wrong" — defensible, but it would invent a new error shape before Day 58 standardises one. 404 keeps this day's filter simple and matches the existing not-found path.
