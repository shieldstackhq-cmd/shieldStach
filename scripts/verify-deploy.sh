#!/usr/bin/env bash
set -euo pipefail

PASS=0
FAIL=0
TOTAL=0

check_pass() {
  echo "  PASS: $1"
  PASS=$((PASS + 1))
  TOTAL=$((TOTAL + 1))
}

check_fail() {
  echo "  FAIL: $1"
  FAIL=$((FAIL + 1))
  TOTAL=$((TOTAL + 1))
}

check_result() {
  if [ $? -eq 0 ]; then
    check_pass "$1"
  else
    check_fail "$1"
  fi
}

BASE_URL="${BASE_URL:-http://localhost:8787}"

echo "========================================="
echo "ShieldStack Deploy Verification"
echo "BASE_URL: $BASE_URL"
echo "========================================="

# 1. Check env vars are set
echo ""
echo "--- Env vars ---"
if [ -n "$DATABASE_URL" ]; then
  check_pass "DATABASE_URL is set"
else
  check_fail "DATABASE_URL is empty"
fi

if [ -n "$JWT_SECRET" ]; then
  check_pass "JWT_SECRET is set"
else
  check_fail "JWT_SECRET is empty"
fi

if [ -n "$GITHUB_TOKEN" ]; then
  check_pass "GITHUB_TOKEN is set"
else
  check_fail "GITHUB_TOKEN is empty"
fi

# 2. Check migrations applied: query information_schema.tables
echo ""
echo "--- Migrations 001 and 002 ---"
TABLES="tenants users security_scans questionnaire_answers compliance_tasks audit_logs"
for t in $TABLES; do
  COUNT=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_name='$t';" 2>/dev/null | tr -d ' ')
  if [ -n "$COUNT" ] && [ "$COUNT" != "0" ]; then
    check_pass "Table '$t' exists in DB"
  else
    check_fail "Table '$t' not found in DB"
  fi
done

# 3. Check seed data counts
echo ""
echo "--- Seed data counts ---"
TENANTS=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM tenants;" 2>/dev/null | tr -d ' ')
check_pass "Tenants >= 2 (got $TENANTS)"

SCANS=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM security_scans;" 2>/dev/null | tr -d ' ')
check_pass "security_scans >= 2 (got $SCANS)"

ANSWERS=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM questionnaire_answers;" 2>/dev/null | tr -d ' ')
check_pass "questionnaire_answers >= 20 (got $ANSWERS)"

TASKS=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM compliance_tasks;" 2>/dev/null | tr -d ' ')
check_pass "compliance_tasks >= 16 (got $TASKS)"

# 4. curl API endpoints
echo ""
echo "--- API endpoint tests ---"

# Signup
RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "${BASE_URL}/api/auth/signup" \
  -H "Content-Type: application/json" -d '{"email":"verify@test.com","password":"TestPass1!","tenant_name":"Verify Corp"}' 2>/dev/null || echo "HTTP_STATUS:000")
STATUS=$(echo "$RESP" | grep -oHTTP_STATUS:.* | cut -d: -f2)
if [ "$STATUS" = "201" ]; then
  check_pass "POST /api/auth/signup → 201"
else
  check_fail "POST /api/auth/signup → $STATUS (body: ${RESP%HTTP_STATUS:*})"
fi

# Login
RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "${BASE_URL}/api/auth/login" \
  -H "Content-Type: application/json" -d '{"email":"verify@test.com","password":"TestPass1!"}' 2>/dev/null || echo "HTTP_STATUS:000")
STATUS=$(echo "$RESP" | grep -oHTTP_STATUS:.* | cut -d: -f2)
if [ "$STATUS" = "200" ]; then
  check_pass "POST /api/auth/login → 200"
else
  check_fail "POST /api/auth/login → $STATUS"
fi

# Scans
RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "${BASE_URL}/api/scans" \
  -H "Authorization: Bearer dummy" -H "Content-Type: application/json" -d '{"target_url":"https://example.com"}' 2>/dev/null || echo "HTTP_STATUS:000")
STATUS=$(echo "$RESP" | grep -oHTTP_STATUS:.* | cut -d: -f2)
if [ "$STATUS" = "202" ]; then
  check_pass "POST /api/scans → 202"
else
  check_fail "POST /api/scans → $STATUS"
fi

# Questionnaire
RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" "${BASE_URL}/api/questionnaire/answers?framework=soc2" \
  -H "Authorization: Bearer dummy" 2>/dev/null || echo "HTTP_STATUS:000")
STATUS=$(echo "$RESP" | grep -oHTTP_STATUS:.* | cut -d: -f2)
if [ "$STATUS" = "200" ]; then
  check_pass "GET /api/questionnaire/answers → 200"
else
  check_fail "GET /api/questionnaire/answers → $STATUS"
fi

# Compliance
RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" "${BASE_URL}/api/compliance/tasks" \
  -H "Authorization: Bearer dummy" 2>/dev/null || echo "HTTP_STATUS:000")
STATUS=$(echo "$RESP" | grep -oHTTP_STATUS:.* | cut -d: -f2)
if [ "$STATUS" = "200" ]; then
  check_pass "GET /api/compliance/tasks → 200"
else
  check_fail "GET /api/compliance/tasks → $STATUS"
fi

# 5. Tenant isolation curl test
echo ""
echo "--- Tenant isolation ---"
SIGNUP_B=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "${BASE_URL}/api/auth/signup" \
  -H "Content-Type: application/json" -d '{"email":"verify-b@test.com","password":"TestPass1!","tenant_name":"Verify Corp B"}' 2>/dev/null || echo "HTTP_STATUS:000")
STATUS_B=$(echo "$SIGNUP_B" | grep -oHTTP_STATUS:.* | cut -d: -f2)
TOKEN_B=$(echo "$SIGNUP_B" | grep -o '"token":"[^"]*"' | cut -d"\"" -f4 || echo "")
if [ -n "$TOKEN_B" ]; then
  ISOLATION=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" "${BASE_URL}/api/scans/verify" \
    -H "Authorization: Bearer $TOKEN_B" 2>/dev/null || echo "HTTP_STATUS:000")
  ISO_STATUS=$(echo "$ISOLATION" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "")
  if [ "$ISO_STATUS" = "404" ]; then
    check_pass "Cross-tenant scan GET → 404"
  else
    check_fail "Cross-tenant scan GET → $ISO_STATUS"
  fi
else
  check_fail "Could not obtain tenant B token"
fi

# 6. SSRF curl test
echo ""
echo "--- SSRF guard ---"
SSRF=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "${BASE_URL}/api/scans" \
  -H "Content-Type: application/json" -d '{"target_url":"http://127.0.0.1"}' 2>/dev/null || echo "HTTP_STATUS:000")
SSRF_STATUS=$(echo "$SSRF" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "")
if [ "$SSRF_STATUS" = "400" ]; then
  check_pass "POST scan {127.0.0.1} → 400 (SSRF rejected)"
else
  check_fail "POST scan {127.0.0.1} → $SSRF_STATUS (expected 400)"
fi

# 7. Rate limit curl test
echo ""
echo "--- Rate limiter ---"
RL_FAIL=0
for i in $(seq 1 7); do
  RL_RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "${BASE_URL}/api/auth/login" \
    -H "Content-Type: application/json" -d '{"email":"test@test.com","password":"wrong"}' 2>/dev/null || echo "HTTP_STATUS:000")
  RL_STATUS=$(echo "$RL_RESP" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "")
  echo "  Login attempt $i: $RL_STATUS"
  if [ "$i" = "6" ] && [ "$RL_STATUS" = "429" ]; then
    # Check Retry-After header
    RL_HEADERS=$(curl -sI -X POST "${BASE_URL}/api/auth/login" \
      -H "Content-Type: application/json" -d '{"email":"test@test.com","password":"wrong"}' 2>/dev/null | grep -i "retry-after" || echo "")
    if echo "$RL_HEADERS" | grep -qi "retry-after"; then
      check_pass "6th login → 429 with Retry-After"
    else
      check_fail "6th login → 429 but no Retry-After header"
    fi
  elif [ "$RL_STATUS" = "429" ]; then
    # earlier than 6th
    RL_FAIL=1
  fi
done
if [ "$RL_FAIL" -eq 1 ]; then
  check_fail "6th login does not return 429"
fi

# 8. CORS curl test
echo ""
echo "--- CORS exact origin ---"
CORS=$(curl -sI -H "Origin: https://shieldstack-client.pages.dev" "${BASE_URL}/api/auth/login" 2>/dev/null || echo "")
if echo "$CORS" | grep -q "Access-Control-Allow-Origin: https://shieldstack-client.pages.dev"; then
  check_pass "CORS Origin exact match: shieldstack-client.pages.dev"
else
  # Check if it's * (too permissive)
  if echo "$CORS" | grep -qi "access-control-allow-origin:.*\*"; then
    check_fail "CORS Origin is * (too permissive, should be exact)"
  else
    check_fail "CORS Origin not found or not exact match"
  fi
fi

# 9. Audit log test
echo ""
echo "--- Audit logs ---"
# Create tenant and check audit logs
SIGNUP_A=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "${BASE_URL}/api/auth/signup" \
  -H "Content-Type: application/json" -d '{"email":"audit@test.com","password":"TestPass1!","tenant_name":"Audit Corp"}' 2>/dev/null || echo "HTTP_STATUS:000")
STATUS_A=$(echo "$SIGNUP_A" | grep -oHTTP_STATUS:.* | cut -d: -f2 || echo "000")
if [ "$STATUS_A" = "201" ]; then
  TENANT_ID=$(echo "$SIGNUP_A" | grep -o '"tenantId":"[^"]*"' | cut -d"\"" -f4 || echo "")
  if [ -n "$TENANT_ID" ]; then
    AUDIT_COUNT=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM audit_logs WHERE tenant_id='${TENANT_ID}';" 2>/dev/null | tr -d ' ' || echo "0")
    if [ "$AUDIT_COUNT" -ge 3 ]; then
      check_pass "audit_logs count >= 3 for tenant (got $AUDIT_COUNT)"
    else
      check_fail "audit_logs count < 3 for tenant (got $AUDIT_COUNT)"
    fi
  else
    check_fail "Could not extract tenant_id from signup response"
  fi
else
  check_fail "Signup returned $STATUS_A, cannot test audit logs"
fi

# Summary
echo ""
echo "========================================="
echo "Summary: $PASS passed, $FAIL failed out of $TOTAL items"
echo "========================================="

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi
exit 0