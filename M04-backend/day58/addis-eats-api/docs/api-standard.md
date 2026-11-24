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
| Unknown resource | 404 |
| Valid request, current state refuses it (closed restaurant, dish off menu, illegal status transition) | 409 — the client must re-read, not retry |
| Unexpected failure | 500 with `Internal server error`; detail in the log only |
