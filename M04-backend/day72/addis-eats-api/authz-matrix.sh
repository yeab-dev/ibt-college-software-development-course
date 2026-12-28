#!/usr/bin/env bash
# 4 callers x 6 rules = 24 live calls. Expected codes come from rules.md.
# The app is restarted for each caller so DELETE/PATCH cannot taint the next one.
set -uo pipefail
cd "$(dirname "$0")"

[[ -f dist/main.js ]] || { echo 'Run npm run build first' >&2; exit 2; }
for p in $(pgrep -f '^node dist/main.js$' 2>/dev/null); do
  echo "Refusing to run: a server is already listening (pid $p)" >&2
  exit 2
done

HOST='http://localhost:3000/api/v1'
DEMO_PASSWORD='AddisEats123!'
TMP="$(mktemp -d /tmp/opencode/day62-matrix.XXXXXX)"
LOG="$TMP/server.log"
PID=''
cleanup() {
  [[ -n "$PID" ]] && kill "$PID" 2>/dev/null || true
  [[ -n "$PID" ]] && wait "$PID" 2>/dev/null || true
  rm -rf "$TMP"
}
trap cleanup EXIT

# Turn the human-readable tables in rules.md into two TSV streams.
node - rules.md "$TMP/calls.tsv" "$TMP/collections.tsv" <<'NODE'
const fs = require('node:fs');
const [source, callsFile, collectionsFile] = process.argv.slice(2);
const lines = fs.readFileSync(source, 'utf8').split('\n');

function section(name) {
  const start = lines.findIndex((line) => line.trim() === `## ${name}`);
  if (start < 0) throw new Error(`rules.md is missing ## ${name}`);
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  return lines.slice(start + 1, end < 0 ? undefined : end)
    .filter((line) => line.startsWith('|'))
    .map((line) => line.split('|').map((cell) => cell.trim()).filter(Boolean));
}

const callers = new Map();
for (const cells of section('Callers')) {
  if (cells.length >= 2 && cells[1].includes('@')) callers.set(cells[0], cells[1]);
}

const labels = ['Almaz', 'Dawit', 'Courier', 'Staff'];
const calls = [];
for (const cells of section('Matrix expectations')) {
  if (!/^\d+$/.test(cells[0] ?? '')) continue;
  const parsed = (cells[1] ?? '').match(/^(\S+)\s+(\S+)(?:\s+body=(\S+))?$/);
  if (!parsed) throw new Error(`Cannot parse call: ${cells[1]}`);
  labels.forEach((label, i) => {
    const email = callers.get(label);
    if (!email) throw new Error(`No email for ${label}`);
    // '-' rather than '' : read collapses consecutive IFS whitespace fields.
    calls.push([cells[0], parsed[1], parsed[2], parsed[3] ?? '-', email, cells[2 + i]].join('\t'));
  });
}
if (calls.length !== 24) throw new Error(`Expected 24 calls, parsed ${calls.length}`);
fs.writeFileSync(callsFile, calls.join('\n') + '\n');

const collections = section('Collection expectations')
  .filter((cells) => (cells[0] ?? '').includes('@'))
  .map((cells) => [cells[0], cells[1], cells[2]].join('\t'))
  .join('\n');
fs.writeFileSync(collectionsFile, collections + '\n');
NODE
[[ -s "$TMP/calls.tsv" ]] || { echo 'Could not parse rules.md' >&2; exit 2; }

export JWT_ACCESS_SECRET="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
export JWT_REFRESH_SECRET="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
export JWT_ACCESS_TTL=10m LOG_LEVEL=info

pass=0; fail=0
check() {
  local name="$1" got="$2" want="$3"
  if [[ "$got" == "$want" ]]; then
    printf 'PASS %-56s %s\n' "$name" "$got"; pass=$((pass + 1))
  else
    printf 'FAIL %-56s got [%s] want [%s]\n' "$name" "$got" "$want"; fail=$((fail + 1))
  fi
}
status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
token_for() {
  curl -s -X POST "$HOST/auth/login" -H 'Content-Type: application/json' \
    --data-binary "{\"email\":\"$1\",\"password\":\"$DEMO_PASSWORD\"}" \
    > "$TMP/login.json"
  node -e '
    const fs = require("node:fs");
    try { process.stdout.write(JSON.parse(fs.readFileSync(process.argv[1], "utf8")).accessToken || ""); }
    catch { process.stdout.write(""); }
  ' "$TMP/login.json"
}
message_of() {
  node -e '
    const fs = require("node:fs");
    try { process.stdout.write(String(JSON.parse(fs.readFileSync(process.argv[1], "utf8")).message)); }
    catch { process.stdout.write("<unparseable>"); }
  ' "$1"
}
start_server() {
  node dist/main.js >> "$LOG" 2>&1 &
  PID=$!
  for _ in $(seq 1 80); do
    [[ "$(status "$HOST/restaurants")" == '200' ]] && return 0
    sleep 0.25
  done
  return 1
}
stop_server() {
  [[ -n "$PID" ]] && kill "$PID" 2>/dev/null || true
  [[ -n "$PID" ]] && wait "$PID" 2>/dev/null || true
  PID=''
}

check 'rules.md parsed into 24 expectations' "$(wc -l < "$TMP/calls.tsv" | tr -d ' ')" '24'

for EMAIL in almaz@example.com dawit@example.com courier@example.com staff@example.com; do
  stop_server
  start_server || { printf 'FAIL server did not start for %s\n' "$EMAIL" >&2; fail=$((fail + 1)); continue; }
  TOKEN="$(token_for "$EMAIL")"
  [[ -n "$TOKEN" ]] || { printf 'FAIL login failed for %s\n' "$EMAIL" >&2; fail=$((fail + 1)); continue; }

  while IFS=$'\t' read -r N METHOD ROUTE BODY EXPECTED_EMAIL EXPECTED; do
    [[ "$EXPECTED_EMAIL" == "$EMAIL" ]] || continue
    CALL_BODY="$TMP/call-$N.json"
    CURL_ARGS=(-s -o "$CALL_BODY" -w '%{http_code}' -X "$METHOD" "$HOST$ROUTE" \
      -H "authorization: Bearer $TOKEN")
    if [[ "$BODY" != '-' ]]; then
      CURL_ARGS+=(-H 'Content-Type: application/json' --data-binary "$BODY")
    fi
    CODE="$(curl "${CURL_ARGS[@]}")"
    check "$EMAIL #$N $METHOD $ROUTE" "$CODE" "$EXPECTED"

    if [[ "$N" == '3' && "$CODE" == '200' ]]; then
      WANT_TOTAL=''; SCOPE=''
      while IFS=$'\t' read -r CEMAIL CTOTAL CSCOPE; do
        if [[ "$CEMAIL" == "$EMAIL" ]]; then WANT_TOTAL="$CTOTAL"; SCOPE="$CSCOPE"; fi
      done < "$TMP/collections.tsv"
      RESULT="$(node - "$CALL_BODY" "$WANT_TOTAL" "$SCOPE" <<'NODE'
const fs = require('node:fs');
const [file, total, scope] = process.argv.slice(2);
let body;
try { body = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { process.exit(1); }
const scoped = scope === 'all'
  ? body.items.every(() => true)
  : body.items.every((item) => {
      const [key, value] = scope.split('=');
      return item[key] === Number(value);
    });
process.stdout.write(body.total === Number(total) && scoped ? 'ok' : 'bad');
NODE
)"
      check "$EMAIL collection total=$WANT_TOTAL scope=$SCOPE" "$RESULT" 'ok'
    fi

    if [[ "$N" == '2' && "$EXPECTED" == '404' ]]; then cp "$CALL_BODY" "$TMP/hidden-$EMAIL.json"; fi
    if [[ "$N" == '6' ]]; then cp "$CALL_BODY" "$TMP/missing-$EMAIL.json"; fi
  done < "$TMP/calls.tsv"

  if [[ -f "$TMP/hidden-$EMAIL.json" && -f "$TMP/missing-$EMAIL.json" ]]; then
    check "$EMAIL hidden and missing 404 messages match" \
      "$(message_of "$TMP/hidden-$EMAIL.json")" \
      "$(message_of "$TMP/missing-$EMAIL.json")"
  fi
done
stop_server

if grep -aFq '403: user' "$LOG"; then
  check 'denials logged the real reason' 'yes' 'yes'
else
  check 'denials logged the real reason' 'no' 'yes'
fi

printf '\n%d passed, %d failed\n' "$pass" "$fail"
[[ "$fail" -eq 0 ]]
