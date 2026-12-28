#!/usr/bin/env bash
# End-to-end proof of register -> login -> call -> expire -> refresh -> rotate.
# Secrets are generated here, used as environment variables, and never committed.
set -uo pipefail
cd "$(dirname "$0")"

[[ -f dist/main.js ]] || { echo 'Run npm run build first' >&2; exit 2; }
for p in $(pgrep -f '^node dist/main.js$' 2>/dev/null); do
  echo "Refusing to run: a server is already listening (pid $p)" >&2
  exit 2
done

TMPDIR_RUN="$(mktemp -d /tmp/opencode/day61-flow.XXXXXX)"
LOG="$TMPDIR_RUN/server.log"
ACCESS_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
REFRESH_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
export JWT_ACCESS_SECRET="$ACCESS_SECRET" JWT_REFRESH_SECRET="$REFRESH_SECRET"
export JWT_ACCESS_TTL=10s LOG_LEVEL=info PORT=3000

pass=0; fail=0
check() {
  local name="$1" got="$2" want="$3"
  if [[ "$got" == "$want" ]]; then
    printf 'PASS %-42s %s\n' "$name" "$got"; pass=$((pass + 1))
  else
    printf 'FAIL %-42s got [%s] want [%s]\n' "$name" "$got" "$want"; fail=$((fail + 1))
  fi
}
assert() {
  local name="$1" message="$2"
  if [[ "$3" == 'ok' ]]; then
    printf 'PASS %-42s %s\n' "$name" "$message"; pass=$((pass + 1))
  else
    printf 'FAIL %-42s %s\n' "$name" "$message"; fail=$((fail + 1))
  fi
}
status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
field() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{console.log(JSON.parse(s)$1||'')}catch{console.log('')}})"; }

node dist/main.js > "$LOG" 2>&1 &
PID=$!
cleanup() {
  kill "$PID" 2>/dev/null || true
  wait "$PID" 2>/dev/null || true
  rm -rf "$TMPDIR_RUN"
}
trap cleanup EXIT
for _ in $(seq 1 60); do
  [[ "$(status http://localhost:3000/api/v1/restaurants)" == '200' ]] && break
  sleep 0.25
done

EMAIL="flow-$(date +%s%N)@example.com"
PASSWORD='FlowPass123'
BODY="$TMPDIR_RUN/credentials.json"
printf '{"email":"%s","password":"%s"}' "$EMAIL" "$PASSWORD" > "$BODY"

curl -s -o "$TMPDIR_RUN/register.json" -w '%{http_code}' \
  -X POST http://localhost:3000/api/v1/auth/register \
  -H 'Content-Type: application/json' --data-binary "@$BODY" > "$TMPDIR_RUN/status"
check '1 register' "$(cat "$TMPDIR_RUN/status")" 201
if grep -qiE 'password|hash' "$TMPDIR_RUN/register.json"; then
  assert '2 register body has no hash' 'hash or password returned' no
else
  assert '2 register body has no hash' 'clean user body' ok
fi
check '3 duplicate email' "$(curl -s -o /dev/null -w '%{http_code}' -X POST http://localhost:3000/api/v1/auth/register -H 'Content-Type: application/json' --data-binary "@$BODY")" 409

check '4 wrong password is Invalid credentials' \
  "$(curl -s http://localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' --data-binary "{\"email\":\"$EMAIL\",\"password\":\"NotThePassword\"}" | field '.message')" \
  'Invalid credentials'

curl -s -o "$TMPDIR_RUN/login.json" -w '%{http_code}' \
  -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' --data-binary "@$BODY" > "$TMPDIR_RUN/status"
check '5 login' "$(cat "$TMPDIR_RUN/status")" 200
ACCESS="$(field '.accessToken' < "$TMPDIR_RUN/login.json")"
REFRESH="$(field '.refreshToken' < "$TMPDIR_RUN/login.json")"
if [[ -n "$ACCESS" && -n "$REFRESH" && "$ACCESS" != "$REFRESH" ]]; then
  assert '6 token pair' 'two distinct tokens' ok
else
  assert '6 token pair' 'tokens missing or identical' no
fi
if grep -qiE 'password|hash' "$TMPDIR_RUN/login.json"; then
  assert '7 login body has no hash' 'hash in token response' no
else
  assert '7 login body has no hash' 'clean token response' ok
fi

check '8 menu is public' "$(status http://localhost:3000/api/v1/restaurants)" 200
check '9 orders need a token' "$(status http://localhost:3000/api/v1/orders)" 401
check '10 orders accept the token' \
  "$(status http://localhost:3000/api/v1/orders -H "authorization: Bearer $ACCESS")" 200

# Keep the signature, change the payload: a forged role must not get through.
TAMPERED="$(ACCESS="$ACCESS" node -e '
const token = process.env.ACCESS;
const [header, payload, signature] = token.split(".");
const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
claims.roles = ["staff"];
const forged = Buffer.from(JSON.stringify(claims)).toString("base64url");
process.stdout.write([header, forged, signature].join("."));
')"
check '11 tampered payload' \
  "$(status http://localhost:3000/api/v1/orders -H "authorization: Bearer $TAMPERED")" 401

# Sign an already-expired token with the same secret/issuer/algorithms. This
# tests the guard's expiry check without depending on wall-clock timing.
EXPIRED="$(node -e '
const jwt = require("jsonwebtoken");
process.stdout.write(jwt.sign(
  { sub: 1, email: "expired@example.com", roles: ["customer"] },
  process.env.JWT_ACCESS_SECRET,
  { expiresIn: "-1s", issuer: "addis-eats" },
));
')"
check '12 expired access token' \
  "$(status http://localhost:3000/api/v1/orders -H "authorization: Bearer $EXPIRED")" 401

curl -s -o "$TMPDIR_RUN/refresh.json" -w '%{http_code}' \
  -X POST http://localhost:3000/api/v1/auth/refresh \
  -H 'Content-Type: application/json' \
  --data-binary "{\"refreshToken\":\"$REFRESH\"}" > "$TMPDIR_RUN/status"
check '13 refresh after expiry' "$(cat "$TMPDIR_RUN/status")" 200
NEW_ACCESS="$(field '.accessToken' < "$TMPDIR_RUN/refresh.json")"
NEW_REFRESH="$(field '.refreshToken' < "$TMPDIR_RUN/refresh.json")"
if [[ "$NEW_ACCESS" != "$ACCESS" && "$NEW_REFRESH" != "$REFRESH" ]]; then
  assert '14 rotation' 'both tokens rotated' ok
else
  assert '14 rotation' 'token reuse detected' no
fi
check '15 old refresh token rejected' \
  "$(status -X POST http://localhost:3000/api/v1/auth/refresh -H 'Content-Type: application/json' --data-binary "{\"refreshToken\":\"$REFRESH\"}")" 401
check '16 access token cannot refresh' \
  "$(status -X POST http://localhost:3000/api/v1/auth/refresh -H 'Content-Type: application/json' --data-binary "{\"refreshToken\":\"$ACCESS\"}")" 401
check '17 new access token works' \
  "$(status http://localhost:3000/api/v1/orders -H "authorization: Bearer $NEW_ACCESS")" 200
check '18 /me returns the user' \
  "$(curl -s http://localhost:3000/api/v1/auth/me -H "authorization: Bearer $NEW_ACCESS" | field '.email')" "$EMAIL"

leaked=''
for needle in "$PASSWORD" "$ACCESS_SECRET" "$REFRESH_SECRET" "$ACCESS" "$REFRESH" "$NEW_ACCESS" "$NEW_REFRESH" "$EXPIRED"; do
  if [[ -n "$needle" ]] && grep -aFq -- "$needle" "$LOG"; then
    leaked="$needle"; break
  fi
done
if [[ -n "$leaked" ]]; then
  assert '19 no secret or token logged' 'raw secret found in server log' no
else
  assert '19 no secret or token logged' 'no raw value in server log' ok
fi

if node - "$LOG" <<'NODE'
const fs = require('node:fs');
const lines = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean);
const nonJson = lines.filter((line) => { try { JSON.parse(line); return false; } catch { return true; } });
if (nonJson.length) {
  console.error(`FAIL ${'20 every log line is JSON'.padEnd(42)} ${nonJson.length} non-JSON line(s)`);
  process.exit(1);
}
console.log(`PASS ${'20 every log line is JSON'.padEnd(42)} ${lines.length} lines`);
NODE
then
  pass=$((pass + 1))
else
  fail=$((fail + 1))
fi

printf '\n%d passed, %d failed\n' "$pass" "$fail"
[[ "$fail" -eq 0 ]]
