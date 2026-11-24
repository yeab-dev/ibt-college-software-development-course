#!/usr/bin/env bash
# Prove redaction and the shared request id with one deliberately sensitive request.
# Usage: ./check-logs.sh [path-to-an-existing-log]
# With no argument it starts `dist/main.js`, sends the request and scans that run.
set -uo pipefail
cd "$(dirname "$0")"

SECRET='super-secret-token'
KEY='local-test-key'
PHONE='0912345678'
REQUEST_ID='d60-check-secrets'
fail=0

pass() { printf 'PASS %-38s %s\n' "$1" "$2"; }
bad()  { printf 'FAIL %-38s %s\n' "$1" "$2"; fail=$((fail + 1)); }

missing() {
  local name="$1" needle="$2"
  if grep -aFq -- "$needle" "$LOG"; then
    bad "$name" "found raw value in log"
  else
    pass "$name" "not present"
  fi
}

LOG="${1:-}"
if [[ -z "$LOG" ]]; then
  [[ -f dist/main.js ]] || { echo 'Run npm run build first' >&2; exit 2; }
  LOG="$(mktemp)"
  export API_KEY="$KEY" LOG_LEVEL=info
  node dist/main.js > "$LOG" 2>&1 &
  pid=$!
  trap 'kill "$pid" 2>/dev/null || true' EXIT
  for _ in $(seq 1 40); do
    curl -sf -o /dev/null "http://localhost:3000/api/v1/restaurants" \
      -H "x-api-key: $KEY" && break
    sleep 0.25
  done
  curl -s -o /dev/null -X POST http://localhost:3000/api/v1/orders \
    -H 'Content-Type: application/json' \
    -H "x-api-key: $KEY" \
    -H "authorization: Bearer $SECRET" \
    -H "x-request-id: $REQUEST_ID" \
    --data-binary "{\"customer\":\"Almaz\",\"area\":\"Bole\",\"restaurantId\":1,\"telebirrPhone\":\"$PHONE\",\"lines\":[{\"dishId\":1,\"quantity\":2}]}"
  sleep 1
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
  trap - EXIT
fi

missing 'authorization token redacted'    "$SECRET"
missing 'x-api-key redacted'              "$KEY"
missing 'telebirr phone redacted'         "$PHONE"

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
const redacted = objects.filter((o) => o && o.req?.headers &&
  o.req.headers.authorization === '[redacted]' && o.req.headers['x-api-key'] === '[redacted]');
if (!redacted.length) {
  console.error('FAIL censor placeholder present        no redacted headers seen');
  broken++;
} else {
  console.log(`PASS censor placeholder present        ${redacted.length} line(s)`);
}
process.exit(broken ? 1 : 0);
NODE

printf '\n%s\n' "$([[ "$fail" -eq 0 ]] && echo 'check-logs.sh: all checks passed' || echo 'check-logs.sh: FAILED')"
exit "$fail"
