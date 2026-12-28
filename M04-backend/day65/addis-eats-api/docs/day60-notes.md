# Day 60 notes — a queryable log and a page a stranger can order from

Two deliverables: logs a machine can query, and documentation a stranger can use without asking a question.

## 1 · Structured logging

`nestjs-pino` owns the log. `src/logger.config.ts` exports `pinoHttpOptions()` so the rules can be unit-tested, and `structuredLogger()` registers `LoggerModule.forRoot()` globally.

| Setting | Value | Why |
|---|---|---|
| `level` | `LOG_LEVEL` or `info` | Production can raise verbosity without a rebuild; 12-factor config comes from the environment. |
| `transport` | `pino-pretty` only when `NODE_ENV=development` | Pretty output is a laptop convenience; JSON to stdout is what a log shipper can parse. |
| output | stdout, unbuffered | The platform collects it; the app neither rolls nor writes its own files. |

`main.ts` creates the app with `bufferLogs: true`, installs `app.useLogger(app.get(Logger))` and calls `app.flushLogs()`. Without those three lines Nest's own "Starting Nest application…" and route-mapping lines are plain text among JSON objects, and criterion 1 fails on an untouched startup.

### The request id, without threading it through methods

Day 59 put the id in `x-request-id`. pino-http names that field `reqId` only in quiet mode, which we do not use, so renaming `customAttributeKeys.reqId` did nothing. The fix is `customProps`:

```ts
customProps: (req) => ({ requestId: header(req) }),
```

pino-http makes a child logger with those bindings; nestjs-pino puts that child into `AsyncLocalStorage`. `PinoLogger` calls in `OrdersService.create` and `LoggingInterceptor` therefore inherit `requestId` without an extra method argument. One request produces three lines — service, interceptor, completion — all with the same top-level `requestId`.

`LoggingInterceptor` logs fields (`method`, `url`, `handler`, `outcome`, `durationMs`), not an interpolated sentence. A query becomes `durationMs > 500`, not a regular expression.

### Redaction in one place

```ts
redact: {
  paths: ['req.headers.authorization', "req.headers['x-api-key']",
          'req.body.password', 'req.body.telebirrPhone', '*.phone', '*.telebirrPhone'],
  censor: '[redacted]',
}
```

Pino censors by path before the line is written. Forty call sites cannot forget. A phone number is personal data under Ethiopia's data-protection framework; "it was only in the log" is not a defence. `./check-logs.sh` sends one POST with all three sensitive values and greps the resulting log for each raw value, then checks that every line is one JSON object and that the request's lines share an id. All checks pass.

## 2 · Swagger

`src/swagger.setup.ts` builds the document. What each choice buys:

- `setDescription` names the two surprises — santim, not birr, and the TeleBirr phone format. Two honest sentences beat a paragraph of generic REST prose.
- `addTag` per resource groups the page; root and dev controllers use `@ApiExcludeController()` so the map stays accurate.
- `addApiKey(...)` plus `addSecurityRequirements('api-key')`: the first registers the scheme, the second makes Swagger UI show **Authorize**. With only the first, a stranger cannot satisfy the API-key gate from the page.
- `@ApiOperation({ summary })` on every handler; `@ApiOkResponse` / `@ApiCreatedResponse` with real DTO classes (interfaces are erased at runtime, so they produce empty schemas); `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse`, `@ApiForbiddenResponse`, `@ApiNotFoundResponse`, `@ApiConflictResponse` for the failures.
- The CLI plugin with `introspectComments: true` turns `@example` comments on DTO fields into body examples. Try it out sends a valid order without the reader knowing the schema.

Local surface: **10 paths / 14 operations**, each with a summary and at least one documented 4xx. The deck says twelve because its default resource set omits `by-area` and the two restaurant sub-resources; those were added on Days 56 and 59 and are documented here too.

`EXPORT_OPENAPI=1 JWT_ACCESS_SECRET=<random> JWT_REFRESH_SECRET=<random> npm run start` writes `openapi.json` and exits without listening. The committed file lets a client generate a typed SDK before the server is running. In `NODE_ENV=production` `configureSwagger` is not called at all, so neither `/docs` nor `/docs-json` exists — a route map is a map for anyone probing the API.

## Verification

- `npm run build`, `npm test` (20), `npm run lint`, `npm run test:e2e` (9).
- `./check-logs.sh` — all checks pass.
- Live `/docs` and `/docs-json` 200; production both 404; the documented order body places a real 201 order with a `Location` header and a server-computed total.
- `TOKEN=<accessToken> ./bad-requests/run-all.sh` still passes 12/12: the new logger and docs changed nothing about the error contract (the runner sends a bearer token since Day 61).
