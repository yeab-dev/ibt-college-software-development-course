# API standard

- Base: `/api/v1`; every collection returns `{ items, total, limit, offset }`.
- Money: integer santim everywhere; format only at the edge.
- Errors: `{ statusCode, message, path, timestamp, requestId }` from one filter.
- Auth: `Authorization: Bearer <accessToken>`; protected by default, `@Public()` opt-out.
- Paging: `limit` 1–50, `offset` >= 0; sorting `-field` descending.
- Validation: global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
