#!/usr/bin/env bash
# Prove JWT redaction and the shared request id with one deliberately sensitive request.
# Usage: ./check-logs.sh [path-to-an-existing-log]
# With no argument it starts `dist/main.js`, registers a user, logs in and
# scans the resulting log. Secrets are generated here and never committed.
set -uo pipefail
cd "$(dirname "$0")"

PHONE='0912345678'
REQUEST_ID='d61-check-secrets'
EMAIL="logs-$(date +%s%N)@example.com"
PASSWORD='LogPass123'
fail=0
pass=0

passmsg() { printf 'PASS %-38s %s\n' "$1" "$2"; pass=$((pass + 1)); }
bad()  { printf 'FAIL %-38s %s\n' "$1" "$2"; fail=$((fail + 1)); }

missing() {
  local name="$1" needle="$2"
  if [[ -n "$needle" ]] && grep -aFq -- "$needle" "$LOG"; then
    bad "$name" "found raw value in log"
  else
    passmsg "$name" "not present"
  fi
}

LOG="${1:-}"
if [[ -z "$LOG" ]]; then
  [[ -f dist/main.js ]] || { echo 'Run npm run build first' >&2; exit 2; }
  for p in $(pgrep -f '^node dist/main.js$' 2>/dev/null); do
    echo "Refusing to run: a server is already listening (pid $p)" >&2
    exit 2
  done
  TMPDIR_RUN="$(mktemp -d /tmp/opencode/day61-logs.XXXXXX)"
  LOG="$TMPDIR_RUN/server.log"
  export JWT_ACCESS_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
  export JWT_REFRESH_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
  export LOG_LEVEL=info
  node dist/main.js > "$LOG" 2>&1 &
  pid=$!
  trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; rm -rf "$TMPDIR_RUN"' EXIT
  for _ in $(seq 1 60); do
    curl -sf -o /dev/null "http://localhost:3000/api/v1/restaurants" && break
    sleep 0.25
  done
  curl -s -o "$TMPDIR_RUN/register.json" -X POST http://localhost:3000/api/v1/auth/register \
    -H 'Content-Type: application/json' \
    --data-binary "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"
  curl -s -o "$TMPDIR_RUN/login.json" -X POST http://localhost:3000/api/v1/auth/login \
    -H 'Content-Type: application/json' \
    --data-binary "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"
  TOKEN="$(node -e '
    const fs = require("node:fs");
    try { process.stdout.write(JSON.parse(fs.readFileSync(process.argv[1], "utf8")).accessToken || ""); }
    catch { process.stdout.write(""); }
  ' "$TMPDIR_RUN/login.json")"
  if [[ -z "$TOKEN" ]]; then
    echo 'Login failed; cannot run the log check' >&2
    exit 2
  fi
  curl -s -o /dev/null -X POST http://localhost:3000/api/v1/orders \
    -H 'Content-Type: application/json' \
    -H "authorization: Bearer $TOKEN" \
    -H "x-request-id: $REQUEST_ID" \
    --data-binary "{\"customer\":\"Almaz\",\"area\":\"Bole\",\"restaurantId\":1,\"telebirrPhone\":\"$PHONE\",\"lines\":[{\"dishId\":1,\"quantity\":2}]}"
  sleep 1
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
  trap - EXIT
else
  TOKEN="${TOKEN:-}"
fi

missing 'bearer token redacted'          "${TOKEN:-}"
missing 'password not logged'            "$PASSWORD"
missing 'access secret not logged'       "${JWT_ACCESS_SECRET:-}"
missing 'refresh secret not logged'      "${JWT_REFRESH_SECRET:-}"
missing 'telebirr phone redacted'        "$PHONE"

node - "$LOG" "$REQUEST_ID" <<'NODE' || fail=$((fail + 1))
const fs = require('node:fs');
const [file, id] = process.argv.slice(2);
const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
const objects = lines.map((line) => {
  try { return JSON.parse(line); } catch { return null; }
});
let broken = 0;
if (objects.some((o) => o === null)) {
  console.error(`FAIL every line is one JSON object       ${lines.filter((_, i) => !objects[i]).length} non-JSON line(s)`);
  broken++;
} else {
  console.log(`PASS every line is one JSON object       ${lines.length} lines`);
}
const fromRequest = objects.filter((o) => o && o.requestId === id);
if (fromRequest.length < 2) {
  console.error(`FAIL all lines share one requestId      only ${fromRequest.length} line(s) found`);
  broken++;
} else {
  console.log(`PASS all lines share one requestId      ${fromRequest.length} lines [${id}]`);
}
if (!objects.some((o) => o && o.msg === 'order created' && o.requestId === id)) {
  console.error('FAIL service log carries the id        no matching "order created" line');
  broken++;
} else {
  console.log('PASS service log carries the id        order created');
}
const redacted = objects.filter((o) => o && o.req?.headers?.authorization === '[redacted]');
if (!redacted.length) {
  console.error('FAIL censor placeholder present        no redacted authorization header seen');
  broken++;
} else {
  console.log(`PASS censor placeholder present        ${redacted.length} line(s)`);
}
process.exit(broken ? 1 : 0);
NODE

printf '\n%s\n' "$([[ "$fail" -eq 0 ]] && echo "check-logs.sh: all checks passed ($pass)" || echo 'check-logs.sh: FAILED')"
exit "$fail"
