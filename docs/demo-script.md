# ShieldStack 5-Minute Investor Demo Runbook

## Prerequisites
- Workers URL: https://<uuid>.workers.dev
- API Base: https://<uuid>.workers.dev/api
- Auth token stored in localStorage or curl -H "Authorization: Bearer <token>"

---

### Step 1 — Account Creation
**Command:**
```bash
curl -X POST https://<uuid>.workers.dev/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"founder@startup.com","password":"SecurePass1!","tenant_name":"ACME Corp"}'
```
**Expected response (201):**
```json
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...","tenantId":"tenant-uuid","userId":"user-uuid"}
```
**What to say (max 20 words):**
"First we create a free account — email and password, tenant domain auto-generated."

**Fallback if signup fails:**
Check error field; 409 means email already registered; try a different email.

---

### Step 2 — Login
**Command:**
```bash
curl -X POST https://<uuid>.workers.dev/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"founder@startup.com","password":"SecurePass1!"}'
```
**Expected response (200):**
```json
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...","tenantId":"tenant-uuid","userId":"user-uuid"}
```
**What to say (max 20 words):**
"Login with same credentials — JWT issued, token stored for next calls."

**Fallback if login fails:**
401 with "Invalid credentials"; verify email/password match; no user enumeration.

---

### Step 3 — Start Security Scan
**Command:**
```bash
curl -X POST https://<uuid>.workers.dev/api/scans \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"target_url":"https://example.com"}'
```
**Expected response (202):**
```json
{"scanId":"scan-uuid","findings":[],"status":"running"}
```
**What to say (max 20 words):**
"We initiate an OWASP Top 10 scan — scan ID returned, results populate in under 10 seconds."

**Fallback if scan times out (under 10s by design):**
Show partial findings with status "partial"; explain token bucket caps at 60 requests.

---

### Step 4 — Poll for Scan Results
**Command (poll every 2s until status != running):**
```bash
curl https://<uuid>.workers.dev/api/scans/scan-uuid \
  -H "Authorization: Bearer <token>"
```
**Expected response when complete:**
```json
{"id":"scan-uuid","tenantId":"tenant-uuid","targetUrl":"https://example.com","status":"complete","findings":[{"severity":"medium","owaspCategory":"A05","endpoint":"https://example.com","fixSuggestion":"Add missing security headers"},{"severity":"low","owaspCategory":"A02","endpoint":"https://example.com","fixSuggestion":"Server header version disclosure"}],"completedAt":"2026-01-01T12:00:00Z"}
```
**What to say (max 20 words):**
"Scan complete — findings shown with severity, category, affected endpoint, and fix suggestion."

**Fallback if no findings:**
Empty array; explain some targets have zero issues; demo still shows control architecture works.

---

### Step 5 — Questionnaire Answers (SOC2)
**Command:**
```bash
curl "https://<uuid>.workers.dev/api/questionnaire/answers?framework=soc2" \
  -H "Authorization: Bearer <token>"
```
**Expected response:**
```json
[{"questionText":"How do you manage user access to production systems?","answer":"Access is managed via role-based permissions with MFA enforced for all production access.","templateMatchScore":80,"source":"template"}]
```
**What to say (max 20 words):**
"We auto-fill security questionnaires from a template library — template match score 0-100, source labeled template, no ML claimed."

**Fallback if empty:**
Show seeded demo data; explain 50 questions across SOC2/GDPR/HIPAA pre-loaded on first run.

---

### Step 6 — Tenant Isolation Proof
**Command (tenant B GETs tenant A's scan):**
```bash
# Tenant B logs in with different credentials
curl https://<uuid>.workers.dev/api/scans/scan-uuid \
  -H "Authorization: Bearer <tenant-b-token>"
```
**Expected response (404):**
```json
{"error":"Not found","code":404}
```
**What to say (max 20 words):"
"Tenant data isolation — cross-tenant scan access returns 404, not 403, no existence leak."

**Fallback:**
If 200 shown, the tenant_id filter is broken; re-verify middleware sets tenantId from JWT only.

---

### Step 7 — Demo Wrap-Up
**What to say:**
"ShieldStack runs on Cloudflare Workers + Neon Postgres, OWASP controls by design, $299/mo self-serve, ready for investor term sheet."

**Total demo time:** ~5 minutes across all 6 steps.