#!/usr/bin/env bash
# 13 security regression attacks. Zero FAIL is the Day 73/75 requirement.
source "$(dirname "$0")/common.sh"

ALMAZ=$(login almaz@example.com)
DAWIT=$(login dawit@example.com)
KITCHEN=$(login kitchen@example.com)
STAFF=$(login staff@example.com)
SHARP_PNG='\x89PNG\r\n\x1a\n'

check '01 no token on /orders' 401 "$(status "$API/orders")"
check '02 tampered token' 401 "$(status "$API/orders" -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.bad.sig')"
check '03 invalid login' 401 "$(status -X POST "$API/auth/login" -H 'Content-Type: application/json' -d '{"email":"almaz@example.com","password":"WrongPassword123!"}')"
check '04 unknown area' 400 "$(status "$API/restaurants/by-area?area=adama")"
check '05 negative paging' 400 "$(status "$API/orders?limit=-1" -H "Authorization: Bearer $ALMAZ")"
check '06 mass assignment on create order' 400 "$(status -X POST "$API/orders" -H "Authorization: Bearer $ALMAZ" -H 'Content-Type: application/json' -d '{"customer":"Almaz","area":"Bole","telebirrPhone":"0912345678","restaurantId":1,"lines":[{"dishId":1,"quantity":1}],"customerId":2}')"
check '07 Dawit reads Almaz order 1 (404 not 403)' 404 "$(status "$API/orders/1" -H "Authorization: Bearer $DAWIT")"
check '08 malformed id' 400 "$(status "$API/orders/abc" -H "Authorization: Bearer $STAFF")"
check '09 closed restaurant order' 409 "$(status -X POST "$API/orders" -H "Authorization: Bearer $ALMAZ" -H 'Content-Type: application/json' -d '{"customer":"Almaz","area":"Bole","telebirrPhone":"0912345678","restaurantId":3,"lines":[{"dishId":5,"quantity":1}]}')"
check '11 kitchen edits other kitchen dish' 404 "$(status -X PATCH "$API/dishes/3" -H "Authorization: Bearer $KITCHEN" -H 'Content-Type: application/json' -d '{"priceSantim":1}')"
check '12 mass assignment on dish PATCH' 400 "$(status -X PATCH "$API/dishes/1" -H "Authorization: Bearer $KITCHEN" -H 'Content-Type: application/json' -d '{"restaurantId":2}')"

# Attack 10 & 13: disguised PHP and 200 sequential menu probes.
printf '<?php system($_GET["c"]); ?>' > /tmp/opencode/shell.php
cp /tmp/opencode/shell.php /tmp/opencode/shell.jpg
check '10 disguised shell.php as .jpg (422)' 422 "$(status -X POST "$API/restaurants/1/image" -H "Authorization: Bearer $KITCHEN" -F "file=@/tmp/opencode/shell.jpg;type=image/jpeg")"

probe=0
for id in $(seq 1 200); do
  code=$(status "$API/restaurants/$id/dishes")
  if [ "$code" != '200' ] && [ "$code" != '404' ]; then probe=1; fi
done
check '13 200 sequential menu probes, no 500' 0 "$probe"
finish
