# Day 63 notes — API security

The theme of the week becomes a name today. Days 58–62 never claimed to teach
security; they taught validation, error shapes, logging, authentication and
authorisation. Running the OWASP API Top 10 against that work shows how much
ordinary engineering closes without a "security" label.

## 1 · The audit, not a shopping list

Five of ten items were already closed before today:

| Item | Closed by | Mechanism |
|---|---|---|
| API1 broken object-level authorisation | Day 62 | `OrderPolicy` + 404 for a hidden row |
| API2 broken authentication | Day 61 | argon2, JWT, one error message |
| API5 broken function-level authorisation | Day 62 | `@Roles` |
| API3 partly | Day 58 | whitelist, `forbidNonWhitelisted` |
| API9 partly | Day 60 | generated Swagger as an endpoint inventory |

API1 is first because an API exposes raw objects by iterable id. A missing
check does not break a page; it returns a valid `200`. The attack needs a
token, a `for` loop and patience, and every log line looks ordinary. That is
why the Day 62 policy came before today's headers and counters.

The threat model comes first: Addis Eats holds order totals, TeleBirr numbers
and delivery addresses. Most real traffic is automated and indiscriminate —
cheap to defend against. A funded attacker is a different discipline; claiming
an afternoon solves it would be dishonest.

## 2 · CORS protects the browser, not the API

Three beliefs are wrong: CORS does not stop calls (curl ignores it), it is not
enforced by the server, and it does not protect the data. What it does is stop
one site's JavaScript from *reading* another site's response. The request may
still reach the handler. That distinction is why rate limiting, not CORS,
protects availability.

The config lives in `CORS_ORIGINS`, not in source. An explicit list plus
`credentials` is required when cookies are used; a wildcard with credentials
is refused by specification. A preflight is the `OPTIONS` request a browser
sends before anything with a JSON content type or an `Authorization` header —
in practice, every request here. `maxAge: 86400` caches it for a day.

This app uses Bearer tokens, so `CORS_CREDENTIALS` defaults to false. Turning
it on later must not turn the origin list into `*`.

## 3 · helmet and the transport underneath

`helmet()` goes first so its headers are on error responses too. HSTS closes
the first-request downgrade window; `X-Content-Type-Options` stops content
sniffing; `X-Frame-Options` stops framing/clickjacking; CSP limits what a
rendered page may load. `X-Powered-By` disappears with it. helmet cannot get a
certificate (Module 7), and its default CSP assumes a server that renders
HTML. The CSP here has a permissive script/style source only for the Swagger
page; a JSON-only service could tighten it further.

Everything in Days 61 and 62 assumed TLS: a Bearer token over plain HTTP is
readable by anyone on the path.

## 4 · Two limits, one refusal shape

Availability (API4) and sensitive flows (API6) need different arithmetic:

- 300/minute globally, keyed by IP: generous enough that a real customer never
  notices.
- 5/15 minutes on login, registration and refresh, keyed by IP **and email**:
  slow and blind, because Day 61 already made login errors uniform. Three
  registrations per hour is stricter still.
- `/health` skips both: a load balancer polling from one address must not be
  told the API is down.

429 answers in Day 58's five-field shape with `Retry-After`, which turns a
refusal into an instruction for a well-behaved client. Without it, clients
retry immediately, stay limited and report an outage. Rate limits do not stop
a botnet with ten thousand addresses; they are one layer beside short tokens,
strong hashing and monitoring. In-memory counters are a Module 7 Redis problem,
and behind a proxy `req.ip` is the proxy unless `trust proxy` is set — but only
when you control that proxy.

**v6 gotcha found today:** named throttlers bind to *every* route unless
`skipIf` opts them in, and `@SkipThrottle()` with no argument skips only the
`default` name. Both are now explicit and covered by e2e tests.

## 5 · Payloads, mass assignment and encoding ownership

SQL injection is preview only: the Day 55 in-memory `Map` cannot be injected
into. Module 5's rule will be parameters always, raw queries only with a
reason. The NoSQL shape `{"email":{"$gt":""}}` is already stopped by
`@IsEmail()` — validation written for tidiness turning out to be an injection
defence. Never build a shell command from input; Day 64 will generate filenames
rather than accept them.

API3 is a *property* failure after an object-level pass. `forbidNonWhitelisted`
rejects `"roles"` in registration, but the pipe only covers routes with DTOs;
the load-bearing defence is `AuthService.register` naming every field it
writes instead of spreading the request body. Explicit beats clever by three
lines.

Stored XSS belongs to the renderer: the frontend encodes for its context (HTML,
attribute or URL). The API validates and stores the truth; HTML-escaping at
write time corrupts the value for the mobile app, the receipt and the CSV
export. Length and character-class constraints plus a CSP are the API's part.

## 6 · Verification

- `npm run build`, `npm test` (32), `npm run lint`, `npm run test:e2e` (21).
- `./attack.sh`: 11 attacks against localhost only — 10 pass, one honest skip
  because no public route deliberately throws a 500. Full results and the two
  real bugs found are in `SECURITY.md`.
- `openapi.json` regenerated with `EXPORT_OPENAPI=1`.
- `requests-d63.http` and `cors-test.html` are the manual versions of the
  same checks.
