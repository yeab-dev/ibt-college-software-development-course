# Day 57 — route audit against the nine naming rules

The nine rules: nouns not verbs; plural collections; lower case and hyphenated; the id identifies nothing else; nesting shows belonging; no file extensions; no trailing slash; filters in the query; at most two levels.

| Written on Day 56 | Verdict | Becomes on Day 57 |
|---|---|---|
| `GET /restaurants` | Correct on all nine | Unchanged (now `/api/v1/restaurants`) |
| `GET /restaurants/open` | Rule 8: a filter wearing a path | `GET /restaurants?isOpen=true` |
| `GET /restaurants/:id/dishes` | Rules 5 and 9: correct nesting, two levels | Unchanged |
| `GET /restaurants/:id/orders` | Rules 5 and 9: correct nesting, two levels | Unchanged |
| `GET /restaurants/:id` | Rule 4: the id identifies | Unchanged |
| `POST /restaurants` | Rules 1 and 2: noun, plural | Unchanged, now returns `Location` |
| `GET /dishes` | Correct | Unchanged |
| `GET /dishes/:id` | Correct | Unchanged |
| `POST /dishes` | Correct | Unchanged, now returns `Location` |
| `GET /orders` | Correct; filters already in the query | Unchanged, now accepts comma-separated `status` and `area` |
| `GET /orders/pending` | Rule 8: the same filter mistake | `GET /orders?status=PENDING` |
| `GET /orders/:id` | Correct | Unchanged |
| `POST /orders` | Correct | Unchanged, now returns `Location` |
| `PATCH /orders/:id/status` | Defensible named sub-action, as the deck notes | Kept, with one sentence of justification in `api-standard.md` |
| `DELETE /orders/:id` | Correct and idempotent | Second call changed from 404 to 204 to satisfy the Day 57 standard |

## Renames, one sentence each

- `GET /restaurants/open` → `?isOpen=true`: a status filter must not become a new path, or every future filter needs a route.
- `GET /orders/pending` → `?status=PENDING`: a view of one collection belongs in the query and then combines with `?area=` for free.
- `DELETE /orders/:id` 404 → 204 on a second call: idempotency is what makes a retry after a dropped connection safe.

The startup route table is two lines shorter than Day 56's: the two filter routes are gone.
