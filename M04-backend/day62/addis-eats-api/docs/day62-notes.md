# Day 62 notes — authorization and protected routes

Yesterday supplied a verified identity. Today that identity is used to answer
*may you do this?* — where "this" depends on the order, its owner, its assigned
rider and its current status.

## 1 · Roles answer one question, not three

A **role** says what someone is (`customer`, `courier`, `restaurant`, `staff`);
a **permission** says what they may do (`orders:cancel`). Four roles cover this
app, so a permission table would be ceremony. `Role` is an array, not a
string: a rider can also order lunch.

Roles live in the signed access token (a *snapshot*). Demoting someone does
not change their existing token for up to 15 minutes. Write that window down
rather than pretending it is zero; shorten `JWT_ACCESS_TTL`, clear the refresh
hash for a ban, or load roles in `JwtStrategy.validate()` if a change must be
immediate — at the cost of a lookup on every request.

`RolesGuard` was written on Day 59 against an object that did not exist. It
works unchanged now because `JwtStrategy.validate()` puts the real user on
`req.user`. `@Roles('courier','staff')` means **either** role is enough. It is
registered second, after `JwtAuthGuard`, in `src/app.module.ts`.

## 2 · Ownership: the question a role cannot answer

Almaz and Dawit are both customers, so a role check lets either read any
order. That is precisely the bug: the answer depends on the resource. The
policy guard loads the row and stashes it on the request:
`@CurrentOrder()` passes it to the handler so the lookup is paid for once.

The staff bypass is at the top of `OrderPolicy.can`, not sprinkled through
five `|| user.roles.includes('staff')` conditions. When the rule changes there
is one line to change.

### 403 or 404

404 for a resource the caller has no right to *see*; 403 for an action they
may not perform on one they can see. A stranger's order and a missing id
answer the same five-field body with message `Order not found`. The id stays
on `OrderNotFoundError` for the server log, which records
`403: user 12 attempted read on order 4821`. Callers learn nothing; operators
learn everything. This choice is recorded in `docs/api-standard.md` so orders
and payments do not disagree.

A courier trying to DELETE an order they are assigned to gets 403 from
`@Roles` before the policy runs — still the right answer. A customer trying
to cancel their own `ON_THE_WAY` order gets 403 from the policy: they can see
it, they just cannot act on it now.

## 3 · A policy is a function of user, resource and action

`OrderAction = 'read' | 'cancel' | 'updateStatus'`. A single
`OrderPolicy.can(user, action, order): boolean` reads like the table in
`rules.md`; a seventh rule is a new case, not a new class. It returns a
boolean and throws nothing, so a guard, a service, a gateway or a unit test
can call it without HTTP.

The `default` branch assigns `action` to `never`. Add `refund` to the union
without writing a rule and TypeScript refuses to compile — an authorisation
decision cannot silently fall through to `false`, or worse to `true`. This is
Day 53's exhaustiveness doing real work.

`@CheckPolicy('cancel')` writes one piece of metadata. `OrderPolicyGuard`
reads it, chooses the action, and applies the 403/404 split. It is registered
third so `req.user` and roles already exist.

### Guard or service?

Guards run before pipes and handlers, see the request, and refuse early.
Services see only their arguments and are the load-bearing layer for jobs and
gateways, where no guard runs. "Is this order yours?" is authorisation and
lives in the guard; "can a PENDING order move to DELIVERED?" is a business
invariant and remains a 409 in `OrdersService`. If a rule must hold for every
caller, put it in the service too — defence in depth, not duplication for its
own sake.

### The collection nobody protects

A guard protects `/orders/:id`; it cannot see `/orders`. `OrdersService.findAll`
applies the same ownership rule to the rows **before** `paginate`, so `total`
and every item are scoped to the caller: staff see all 14, Almaz her 4, Dawit
his 4, Courier the 3 assigned to them, Kitchen the 4 from restaurant 1.
This is the criterion that separates an endpoint-looking fix from an
authorisation fix.

## 4 · Verification

- `npm run build`, `npm test` (31, including six policy specs of which four
  assert refusals), `npm run lint`, `npm run test:e2e` (13).
- `./authz-matrix.sh`: 24 live calls (4 callers × 6 rules) with expectations
  parsed straight from `rules.md`. The app restarts per caller, so the DELETE
  and PATCH calls cannot change another caller's result. It also checks the
  four collection totals, identical 404 messages and the server-side denial
  log. Secrets are generated in the script and never written to disk.
- Temporary check: add `'refund'` to `OrderAction` and run `npm run build`;
  the `never` assignment fails. Revert before committing.
- `openapi.json` regenerated with `EXPORT_OPENAPI=1` and random secrets; the
  new ownership fields and policy responses are documented.
- `bad-requests/run-all.sh` still passes 12/12 with a staff token for the
  `PATCH /orders/1/status` row, which now needs `courier` or `staff`.
- `requests-d62.http` has the manual sequence.

## 5 · Awareness only: OAuth 2.0 and OIDC

The authorization-code flow sends a browser to the provider with `state`
(CSRF defence) and a PKCE `code_challenge`; the provider returns a short-lived
code plus the same state; the **server** exchanges the code back-channel with
`client_secret` and the verifier for tokens; finally the app finds or creates
the user and **issues its own tokens**. Those last tokens are the ones this
module has been building: role checks, ownership and revocation are ours, not
Google's. OIDC adds an `id_token` — verify its signature, `iss`, `aud` and
`exp`, and trust `sub`, not email. Never implement the protocol yourself;
use a provider SDK. No OAuth code was added to Addis Eats today.
