#!/usr/bin/env bash
# Posts all twelve bad requests and checks code, message and the five-field body.
set -uo pipefail

cd "$(dirname "$0")/.."
HOST="${HOST:-http://localhost:3000/api/v1}"
: "${TOKEN:?set TOKEN to an access token from POST /api/v1/auth/login}"
BODY="$(mktemp /tmp/opencode/day61-bad-requests.XXXXXX)"
trap 'rm -f "$BODY"' EXIT

pass=0
fail=0

check() {
  local name="$1" method="$2" path="$3" file="$4" expected="$5" fragment="$6"
  local token="${7:-$TOKEN}"
  local code message keys

  code="$(curl -s -o "$BODY" -w '%{http_code}' -X "$method" \
    "$HOST$path" -H 'Content-Type: application/json' \
    -H "authorization: Bearer $token" \
    --data-binary "@bad-requests/$file")"

  message="$(node -e '
    const fs = require("node:fs");
    const body = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const m = body.message;
    console.log(Array.isArray(m) ? m.join(" | ") : m);
  ' "$BODY" 2>/dev/null || echo '<unparseable>')"

  keys="$(node -e '
    const fs = require("node:fs");
    const body = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    console.log(Object.keys(body).sort().join(","));
  ' "$BODY" 2>/dev/null || echo '<unparseable>')"

  local expected_keys="message,path,requestId,statusCode,timestamp"
  if [[ "$code" == "$expected" && "$message" == *"$fragment"* && "$keys" == "$expected_keys" ]]; then
    printf 'PASS %-2s %-32s %s  %s\n' "$name" "$file" "$code" "$message"
    pass=$((pass + 1))
  else
    printf 'FAIL %-2s %-32s got %s/%s keys=[%s], want %s containing "%s"\n' \
      "$name" "$file" "$code" "$message" "$keys" "$expected" "$fragment"
    fail=$((fail + 1))
  fi
}

check 01 POST /orders 01-bad-phone.json 400 'phone must be a TeleBirr number'
check 02 POST /orders 02-fractional-santim.json 400 'must be a whole number of santim'
check 03 POST /orders 03-negative-santim.json 400 'must be a whole number of santim'
check 04 POST /orders 04-empty-lines.json 400 'lines should not be empty'
check 05 POST /orders 05-nested-missing-dish.json 400 'lines.0.dishId'
check 06 POST /orders 06-unknown-field.json 400 'property isAdmin should not exist'
check 07 POST /orders 07-bad-area.json 400 'area must be one of'
check 08 POST /orders 08-closed-restaurant.json 409 'Restaurant 3 is closed'
check 09 POST /orders 09-dish-not-on-menu.json 409 'Dish 7 is not on the menu of restaurant 1'
check 10 POST /orders 10-unknown-dish.json 404 'Dish 999 not found'
# Day 62: PATCH is @Roles('courier','staff'), so this row needs a staff token.
check 11 PATCH /orders/1/status 11-illegal-transition.json 409 'Cannot move an order from PENDING to DELIVERED' "${STAFF_TOKEN:-$TOKEN}"
check 12 POST /orders 12-scheduled-without-time.json 400 'scheduledFor must be a future time when isScheduled is true'

printf '\n%d passed, %d failed\n' "$pass" "$fail"
[[ "$fail" -eq 0 ]]
