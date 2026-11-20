#!/usr/bin/env bash
# Smoke-test the EShop backend endpoints used by the option-A workflow and verify the
# SUT behaviours that affect test design (lockout, empty product, checkout).
# Run against a freshly started backend: bash scripts/start-sut.sh && bash scripts/smoke-test.sh
BASE="${BASE:-http://localhost:3000}"
j() { curl -s -w '  [HTTP %{http_code}, %{time_total}s]\n' "$@"; }
H='Content-Type: application/json'

echo "== 1. login (seeded user)"
R=$(curl -s -X POST $BASE/api/login -H "$H" -d '{"email":"test@eshop.com","password":"Test1234!"}')
echo "$R" | cut -c1-160
TOKEN=$(echo "$R" | sed -E 's/.*"token":"([^"]+)".*/\1/')
A="Authorization: Bearer $TOKEN"

echo "== 2. products list / search / detail"
j "$BASE/api/products" | cut -c1-120
j "$BASE/api/products?search=iPhone" | cut -c1-160
j "$BASE/api/products/1" | cut -c1-160
j "$BASE/api/products/2" | cut -c1-200
echo "-- unknown product id (spec: 404, SUT: ?)"
j "$BASE/api/products/9999"

echo "== 3. cart + checkout"
j -X POST $BASE/api/cart -H "$H" -H "$A" -d '{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1}'
j $BASE/api/cart -H "$A"
j -X POST $BASE/api/checkout -H "$H" -H "$A" -d '{"total_amount":30000000,"shipping_address":"123 Le Loi, Q1, TP.HCM"}'
j $BASE/api/orders/my-orders -H "$A" | cut -c1-200
echo "-- checkout without token"
j -X POST $BASE/api/checkout -H "$H" -d '{"total_amount":1,"shipping_address":"x"}'

echo "== 4. register a throw-away user, then lockout behaviour (spec: lock on 3rd wrong, 30 s)"
EMAIL="smoke$RANDOM@eshop.com"
j -X POST $BASE/api/register -H "$H" -d "{\"name\":\"Smoke\",\"email\":\"$EMAIL\",\"password\":\"Smoke123!\"}"
for i in 1 2 3; do
  echo "-- wrong password attempt $i"
  j -X POST $BASE/api/login -H "$H" -d "{\"email\":\"$EMAIL\",\"password\":\"wrong\"}"
done
echo "-- correct password right after (locked account?)"
j -X POST $BASE/api/login -H "$H" -d "{\"email\":\"$EMAIL\",\"password\":\"Smoke123!\"}"
echo "== done (restart the backend with scripts/start-sut.sh to reset state)"
