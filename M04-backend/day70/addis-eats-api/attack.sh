#!/usr/bin/env bash
# Day 63 — run the attack list against YOUR OWN API on YOUR OWN machine.
# Nothing here contacts a remote host: BASE is always 127.0.0.1.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT="${PORT:-3317}"
BASE="http://127.0.0.1:${PORT}/api/v1"
TMP="$(mktemp -d)"
ACCESS_SECRET="$(openssl rand -hex 32)"
REFRESH_SECRET="$(openssl rand -hex 32)"
SERVER_PID=""
PASS=0
FAIL=0
SKIP=0

cleanup() {
  if [ -n "$SERVER_PID" ]; then kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true; fi
  rm -rf "$TMP"
}
trap cleanup EXIT

cd "$ROOT"

# NODE_ENV=production also proves /docs is not published. Secrets exist only
# in this process's environment; nothing is written to .env or to the log.
JWT_ACCESS_SECRET="$ACCESS_SECRET" \
JWT_REFRESH_SECRET="$REFRESH_SECRET" \
CORS_ORIGINS='https://addiseats.et,https://kitchen.addiseats.et' \
NODE_ENV=production LOG_LEVEL=silent PORT="$PORT" \
  node dist/main.js >"$TMP/server.log" 2>&1 &
SERVER_PID=$!

ready=0
for _ in $(seq 1 60); do
  if curl -sf "$BASE/health" >/dev/null 2>&1; then ready=1; break; fi
  sleep 0.2
done
if [ "$ready" -ne 1 ]; then
  echo "server did not start; see log below" >&2
  cat "$TMP/server.log" >&2
  exit 1
fi

status() {
  curl -sS -D "$TMP/headers" -o "$TMP/body" -w '%{http_code}' "$@"
}

record() {
  local n="$1" item="$2" what="$3" expected="$4" actual="$5" state="$6"
  printf '%-3s | %-4s | %-42s | %-24s | %-24s | %s\n' \
    "$n" "$item" "$what" "$expected" "$actual" "$state"
}

check() {
  local n="$1" item="$2" what="$3" expected="$4" actual="$5"
  if [ "$expected" = "$actual" ]; then
    record "$n" "$item" "$what" "$expected" "$actual" 'PASS'
    PASS=$((PASS + 1))
  else
    record "$n" "$item" "$what" "$expected" "$actual" 'FAIL'
    FAIL=$((FAIL + 1))
  fi
}

header_value() {
  tr -d '\r' <"$TMP/headers" | grep -i "^$1:" | head -1 | awk '{print $2}'
}

echo
printf '%-3s | %-4s | %-42s | %-24s | %-24s | %s\n' '#' 'Item' 'Attack' 'Expected' 'Actually happened' 'Result'
printf -- '---+------+--------------------------------------------+--------------------------+--------------------------+------\n'

# 1 · object-level authorisation: a valid token, an iterable id.
token="$(
  status -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
    -d '{"email":"almaz@example.com","password":"AddisEats123!"}' >/dev/null
  node -e "process.stdout.write(JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken)" <"$TMP/body"
)"
strangers=0
for id in $(seq 1 20); do
  case "$id" in 1 | 5 | 9 | 13) continue ;; esac # Almaz's own four
  code="$(status -H "Authorization: Bearer $token" "$BASE/orders/$id")"
  [ "$code" = '404' ] && strangers=$((strangers + 1))
done
check 1 API1 'GET /orders/1..20 with a real token' '16 x 404' "$strangers x 404"

# 2 · mass assignment: a field the DTO never declares.
code="$(status -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
  --data-binary @bad-bodies/roles-staff.json)"
if [ "$code" = '400' ] && grep -q 'roles' "$TMP/body"; then
  check 2 API3 'Register with roles: ["staff"]' '400 + roles' '400 + roles'
else
  check 2 API3 'Register with roles: ["staff"]' '400 + roles' "$code"
fi

# 3 · credential stuffing: the strict limit, keyed by IP + email.
codes=''
for _ in $(seq 1 6); do
  code="$(status -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
    -d '{"email":"dawit@example.com","password":"WrongPassword123"}')"
  codes="$codes $code"
done
retry="$(header_value 'retry-after')"
if [ "$codes" = ' 401 401 401 401 401 429' ] && [ -n "$retry" ]; then
  check 3 API6 'Six wrong logins in a row' '401x5 429 + Retry' '401x5 429 + Retry'
elif [ "$codes" = ' 401 401 401 401 401 429' ]; then
  check 3 API6 'Six wrong logins in a row' '401x5 429 + Retry' '429 without Retry'
else
  check 3 API6 'Six wrong logins in a row' '401x5 429 + Retry' "$codes"
fi

# 4 · resource consumption: the body-size limit.
node -e 'require("fs").writeFileSync(process.argv[1], JSON.stringify({email:"big@example.com",password:"x".repeat(5*1024*1024)}))' "$TMP/huge.json"
code="$(status -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
  --data-binary "@$TMP/huge.json")"
check 4 API4 'A 5 MB JSON body' '413' "$code"

# 5 · function-level authorisation: a visible order, an illegal action.
code="$(status -X DELETE "$BASE/orders/9" -H "Authorization: Bearer $token")"
check 5 API5 'DELETE /orders/9 as its owner' '403' "$code"

# 6 and 7 · broken authentication: absent and expired tokens.
code="$(status "$BASE/orders")"
check 6 API2 'GET /orders with no Authorization' '401' "$code"
expired="$(
  JWT_ACCESS_SECRET="$ACCESS_SECRET" node --input-type=module -e '
    import { JwtService } from "@nestjs/jwt";
    const jwt = new JwtService();
    process.stdout.write(await jwt.signAsync(
      { sub: 1, email: "almaz@example.com", roles: ["customer"] },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: "-1s", issuer: "addis-eats" },
    ));'
)"
code="$(status "$BASE/orders" -H "Authorization: Bearer $expired")"
check 7 API2 'GET /orders with an expired token' '401' "$code"

# 8 · inventory and misconfiguration: docs in production.
code="$(status "http://127.0.0.1:${PORT}/docs")"
check 8 API8 'GET /docs with NODE_ENV=production' '404' "$code"

# 9 · CORS: the browser is told not to read a foreign origin's response.
curl -sS -D "$TMP/headers" -o /dev/null -X OPTIONS "$BASE/orders" \
  -H 'Origin: https://evil.example' -H 'Access-Control-Request-Method: POST'
foreign="$(header_value 'access-control-allow-origin')"
curl -sS -D "$TMP/headers" -o /dev/null -X OPTIONS "$BASE/orders" \
  -H 'Origin: https://addiseats.et' -H 'Access-Control-Request-Method: POST'
known="$(header_value 'access-control-allow-origin')"
if [ -z "$foreign" ] && [ "$known" = 'https://addiseats.et' ]; then
  check 9 API8 'OPTIONS preflight from evil.example' 'no allow-origin' 'no allow-origin'
else
  check 9 API8 'OPTIONS preflight from evil.example' 'no allow-origin' "foreign=$foreign known=$known"
fi

# 10 · a forced 500. No public route deliberately throws, so this one is
# checked in process: AllExceptionsFilter's unit test asserts a generic body
# with no stack trace. Do not claim an HTTP result that was not observed.
record 10 API8 'Force a 500 and read the body' 'no stack trace' 'not reachable over HTTP' 'SKIP'
SKIP=$((SKIP + 1))

# 11 · an extra attack of our own: NoSQL-shaped input, closed by @IsEmail.
code="$(status -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  --data-binary @bad-bodies/nosql-email.json)"
check 11 API3 'Login with email: {"$gt":""}' '400' "$code"

echo
echo "PASS=$PASS FAIL=$FAIL SKIP=$SKIP  (server log: $TMP/server.log, removed on exit)"
[ "$FAIL" -eq 0 ]
