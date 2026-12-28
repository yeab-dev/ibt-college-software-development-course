#!/usr/bin/env bash
set -euo pipefail
API="${API:-http://localhost:3000/api/v1}"
PASS="${TEST_PASSWORD:-AddisEats123!}"
FAILS=0
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

login() {
  local email="$1"
  curl -sS -o "$TMP/login.json" -w '%{http_code}' \
    -X POST "$API/auth/login" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$email\",\"password\":\"$PASS\"}" >/dev/null
  node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).accessToken ?? "")' "$TMP/login.json"
}

status() {
  curl -sS -o "$TMP/body.json" -w '%{http_code}' "$@"
}

check() {
  local label="$1" expected="$2" actual="$3"
  if [ "$expected" = "$actual" ]; then
    printf 'PASS %-58s %s\n' "$label" "$actual"
  else
    printf 'FAIL %-58s expected %s got %s\n' "$label" "$expected" "$actual"
    FAILS=$((FAILS + 1))
  fi
}

finish() {
  echo "RESULT: $FAILS FAIL"
  exit "$FAILS"
}
