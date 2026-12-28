#!/usr/bin/env bash
# 45 cells: nine routes x five roles. Zero FAIL is the Day 73/75 requirement.
source "$(dirname "$0")/common.sh"

ALMAZ=$(login almaz@example.com)
DAWIT=$(login dawit@example.com)
COURIER=$(login courier@example.com)
KITCHEN=$(login kitchen@example.com)
STAFF=$(login staff@example.com)

call() {
  local role="$1" token="$2" method="$3" path="$4" expected="$5" label="$6"
  local actual
  actual=$(status -X "$method" "$API$path" -H "Authorization: Bearer $token")
  check "$role $label" "$expected" "$actual"
}

for spec in \
  "almaz|$ALMAZ" "dawit|$DAWIT" "courier|$COURIER" "kitchen|$KITCHEN" "staff|$STAFF"; do
  role="${spec%%|*}"; token="${spec#*|}"
  call "$role" "$token" GET  '/restaurants'            200 'list restaurants'
  call "$role" "$token" GET  '/dishes'                 200 'list dishes'
  call "$role" "$token" GET  '/orders'                 200 'list own orders'
  call "$role" "$token" GET  '/orders/1'               "$( [ "$role" = almaz ] || [ "$role" = kitchen ] || [ "$role" = staff ] && echo 200 || echo 404 )" 'read Almaz order 1'
  call "$role" "$token" GET  '/orders/2'               "$( [ "$role" = dawit ] || [ "$role" = courier ] || [ "$role" = staff ] && echo 200 || echo 404 )" 'read Dawit order 2'
  actual=$(status -X POST "$API/orders" -H "Authorization: Bearer $token" -H 'Content-Type: application/json' \
    -d '{"customer":"Almaz","area":"Bole","telebirrPhone":"0912345678","restaurantId":1,"lines":[{"dishId":1,"quantity":1}]}')
  check "$role place order" 201 "$actual"
  call "$role" "$token" PATCH '/dishes/1'              "$( [ "$role" = kitchen ] || [ "$role" = staff ] && echo 200 || echo 403 )" 'edit own dish 1'
  call "$role" "$token" PATCH '/dishes/3'              "$( [ "$role" = staff ] && echo 200 || { [ "$role" = kitchen ] && echo 404 || echo 403; } )" 'edit other kitchen dish 3'
  call "$role" "$token" POST '/auth/logout'            204 'logout'
done
finish
