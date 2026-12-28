#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8787}"
OUTPUT_FILE="docs/demo-output-$(date +%s).json"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

mkdir -p docs

echo "Running ShieldStack demo verification against $BASE_URL"
echo "Output will be saved to: $OUTPUT_FILE"
echo "Timestamp: $TIMESTAMP"
echo ""

PASS=0
FAIL=0
TOTAL=0

log_step() {
  echo "  Step $1: $2"
}

run_curl() {
  local desc="$1"
  local method="$2"
  local url="$3"
  local body="$4"
  local headers="$5"
  
  local curl_cmd="curl -sS -w \"\nHTTP_STATUS:%{http_code}\n\""
  if [ -n "$body" ]; then
    curl_cmd+=" -X $method -H 'Content-Type: application/json' -d '$body'"
  else
    curl_cmd+=" -X $method"
  fi
  if [ -n "$headers" ]; then
    for h in $headers; do
      curl_cmd+=" -H '$h'"
    done
  fi
  
  local result=$(eval "$curl_cmd" 2>/dev/null) || local result="HTTP_STATUS:000"
  echo "$result"
}

save_json() {
  local json_data="$1"
  echo "$json_data" | python3 -c "import sys,json; d=json.load(sys.stdin); json.dump(d, open('$OUTPUT_FILE', 'w'), indent=2)" 2>/dev/null || echo "$json_data" >> "$OUTPUT_FILE"
}

# Step 1: POST /api/auth/signup
echo "=== Step 1: POST /api/auth/signup ==="
STEP1=$(run_curl 1 POST "${BASE_URL}/api/auth/signup" '{"email":"demo@verifier.com","password":"DemoPass123!","tenant_name":"Demo Tenant"}' "")
STATUS1=$(echo "$STEP1" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
echo "  HTTP status: $STATUS1"
if [ "$STATUS1" = "201" ]; then
  PASS=$((PASS + 1))
else
  FAIL=$((FAIL + 1))
fi
TOTAL=$((TOTAL + 1))

# Step 2: POST /api/auth/login
echo "=== Step 2: POST /api/auth/login ==="
STEP2=$(run_curl 2 POST "${BASE_URL}/api/auth/login" '{"email":"demo@verifier.com","password":"DemoPass123!"}' "")
STATUS2=$(echo "$STEP2" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
echo "  HTTP status: $STATUS2"
if [ "$STATUS2" = "200" ]; then
  PASS=$((PASS + 1))
else
  FAIL=$((FAIL + 1))
fi
TOTAL=$((TOTAL + 1))
TOKEN=$(echo "$STEP2" | grep -o '"token":"[^"]*"' | cut -d"\"" -f4 || echo "")

# Step 3: POST /api/scans
echo "=== Step 3: POST /api/scans ==="
STEP3=$(run_curl 3 POST "${BASE_URL}/api/scans" '{"target_url":"https://example.com"}' "")
STATUS3=$(echo "$STEP3" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
echo "  HTTP status: $STATUS3"
SCAN_ID=$(echo "$STEP3" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('scanId',''))" 2>/dev/null || echo "")
if [ "$STATUS3" = "202" ]; then
  PASS=$((PASS + 1))
else
  FAIL=$((FAIL + 1))
fi
TOTAL=$((TOTAL + 1))

# Step 4: Poll GET /api/scans/:id
echo "=== Step 4: Poll GET /api/scans/$SCAN_ID ==="
POLL_COUNT=0
STATUS_POLLED="running"
while [ "$POLL_COUNT" -lt 20 ]; do
  await_sleep 2
  POLL_COUNT=$((POLL_COUNT + 1))
  STEP4=$(run_curl "$POLL_COUNT" GET "${BASE_URL}/api/scans/$SCAN_ID" "" "Authorization: Bearer $TOKEN")
  STATUS4=$(echo "$STEP4" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
  STATUS_POLLED=$(echo "$STEP4" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status',''))" 2>/dev/null || echo "unknown")
  await_sleep() {
  local n=$1
  python3 -c "import time; time.sleep($n)"
}
await_sleep 2
  if [ "$STATUS_POLLED" = "complete" ] || [ "$STATUS_POLLED" = "partial" ]; then
    break
  fi
done
if [ "$STATUS_POLLED" = "complete" ] || [ "$STATUS_POLLED" = "partial" ]; then
  PASS=$((PASS + 1))
else
  FAIL=$((FAIL + 1))
fi
TOTAL=$((TOTAL + 1))

# Step 5: GET /api/questionnaire/answers?framework=soc2
echo "=== Step 5: GET /api/questionnaire/answers?framework=soc2 ==="
STEP5=$(run_curl 5 GET "${BASE_URL}/api/questionnaire/answers?framework=soc2" "" "Authorization: Bearer $TOKEN")
STATUS5=$(echo "$STEP5" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
echo "  HTTP status: $STATUS5"
if [ "$STATUS5" = "200" ]; then
  PASS=$((PASS + 1))
else
  FAIL=$((FAIL + 1))
fi
TOTAL=$((TOTAL + 1))

# Step 6: Tenant isolation
echo "=== Step 6: Tenant isolation ==="
# Create tenant B
SIGNUP_B=$(run_curl 6a POST "${BASE_URL}/api/auth/signup" '{"email":"tenant-b@verifier.com","password":"DemoPass123!","tenant_name":"Tenant B"}' "")
STATUS_B=$(echo "$SIGNUP_B" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
if [ "$STATUS_B" = "201" ]; then
  TOKEN_B=$(echo "$SIGNUP_B" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('token',''))" 2>/dev/null || echo "")
  ISOLATION=$(run_curl 6b GET "${BASE_URL}/api/scans/$SCAN_ID" "" "Authorization: Bearer $TOKEN_B")
  ISO_STATUS=$(echo "$ISOLATION" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
  echo "  Tenant B gets tenant A scan: $ISO_STATUS"
  if [ "$ISO_STATUS" = "404" ]; then
    PASS=$((PASS + 1))
  else
    FAIL=$((FAIL + 1))
  fi
else
  FAIL=$((FAIL + 1))
fi
TOTAL=$((TOTAL + 1))

# Summary
echo ""
echo "========================================="
echo "Demo verification summary: $PASS passed, $FAIL failed out of $TOTAL items"
echo "Output file: $OUTPUT_FILE"
echo "========================================="

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi
exit 0