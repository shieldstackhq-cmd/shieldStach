# ShieldStack Deploy Runbook

Deploy must be run from a network that can reach Cloudflare — this environment cannot, so the founder runs Parts 1–3 locally.

## PART 1 — Pre-flight (5 minutes)

### 1. Verify wrangler auth
```
npx wrangler whoami
```
Expected: shows the Cloudflare account email and account ID. If not logged in: `npx wrangler login`.

### 2. Verify Neon project exists and copy pooled connection string
- Go to console.neon.tech → project → Connection Details → copy the string with "-pooler" in the hostname.
- Confirm it starts with `postgresql://` and contains `-pooler`.
- Do NOT use the direct (non-pooler) string for Workers.

### 3. Run migrations against Neon
```
psql "$DATABASE_URL" -f server/migrations/001_init.sql
psql "$DATABASE_URL" -f server/migrations/002_audit_logs.sql
psql "$DATABASE_URL" -c "\dt"
```
Expected: shows tenants, users, security_scans, questionnaire_answers, compliance_tasks, audit_logs.

### 4. Generate JWT_SECRET
```
openssl rand -base64 48
```
Copy the 64-char output — no newline.

### 5. Create GitHub token for PR comments (optional for first deploy)
github.com/settings/tokens → fine-grained → repo scope → read/write issues. Copy.

## PART 2 — Deploy (3 minutes)

### 6. Set secrets
```
cd ~/saas
npx wrangler secret put DATABASE_URL
# paste pooled Neon string, press enter
npx wrangler secret put JWT_SECRET
# paste the openssl output
npx wrangler secret put GITHUB_TOKEN
# paste the GitHub token (optional; skip if not testing PR comments yet)
```

### 7. Deploy
```
npx wrangler deploy
```
Expected output includes: "Published shieldstack-api" and a URL like `https://shieldstack-api.<subdomain>.workers.dev`. Copy that URL — it is `BASE_URL`.

### 8. Verify deployment is live
```
curl -sS -i "$BASE_URL/api/auth/login" -X POST -H "Content-Type: application/json" -d '{"email":"x@x.com","password":"wrongpass"}' --max-time 15
```
Expected: HTTP 401 or 400 (not 500, not connection refused, not timeout). If 500, check `wrangler tail` before continuing.

### 9. Seed demo data
```
npx tsx scripts/seed-demo.ts
npx tsx scripts/seed-questionnaire.ts
psql "$DATABASE_URL" -c "SELECT count(*) FROM tenants;"
```
Expected: returns >= 2.

### 10. Point the frontend at the live backend
- In Cloudflare Pages project for shieldstack-client → Settings → Environment variables → add `NEXT_PUBLIC_API_URL` = `$BASE_URL` (production + preview).
- Trigger a redeploy (push to main or "Retry deployment" in Pages dashboard).
- Confirm: open `https://1bc2a054.shieldstack-client.pages.dev` → open DevTools → Network → click signup → the request goes to your workers.dev URL, not localhost.

## PART 3 — Evidence capture (10 minutes)

Run these in order and paste raw output into `docs/evidence-pack.md`.

### E1. Type-check
```
cd ~/saas && npx tsc --noEmit; echo "EXIT:$?"
cd ../cli && npx tsc --noEmit; echo "EXIT:$?"
```

### E2. Dry-run
```
npx wrangler deploy --dry-run; echo "EXIT:$?"
```

### E3. Tables
```
psql "$DATABASE_URL" -c "\dt"
```

### E4. Seed counts
```
psql "$DATABASE_URL" -c "SELECT (SELECT count(*) FROM tenants) AS tenants, (SELECT count(*) FROM security_scans) AS scans, (SELECT count(*) FROM questionnaire_answers) AS answers, (SELECT count(*) FROM compliance_tasks) AS tasks;"
```

### E5. Signup
```
curl -sS -X POST "$BASE_URL/api/auth/signup" -H "Content-Type: application/json" -d '{"email":"evidence-a@shieldstack.dev","password":"EvidencePass123!","tenant_name":"Evidence Tenant A"}' -w "\nHTTP_STATUS:%{http_code}\n" --max-time 15
```

### E6. Login (save token)
```
TOKEN_A=$(curl -sS -X POST "$BASE_URL/api/auth/login" -H "Content-Type: application/json" -d '{"email":"evidence-a@shieldstack.dev","password":"EvidencePass123!"}' --max-time 15 | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")
echo "TOKEN_A set: ${#TOKEN_A} chars"
```

### E7. Create scan
```
SCAN_ID=$(curl -sS -X POST "$BASE_URL/api/scans" -H "Authorization: Bearer $TOKEN_A" -H "Content-Type: application/json" -d '{"target_url":"https://example.com"}' --max-time 15 | python3 -c "import sys,json; print(json.load(sys.stdin)['scanId'])")
echo "SCAN_ID: $SCAN_ID"
```

### E8. Poll scan to completion
```
for i in $(seq 1 20); do
  RESP=$(curl -sS "$BASE_URL/api/scans/$SCAN_ID" -H "Authorization: Bearer $TOKEN_A" --max-time 15)
  STATUS=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('status','unknown'))")
  echo "attempt $i: status=$STATUS"
  if [ "$STATUS" = "complete" ] || [ "$STATUS" = "partial" ]; then echo "$RESP" | python3 -m json.tool; break; fi
  sleep 2
done
```

### E9. Questionnaire
```
curl -sS "$BASE_URL/api/questionnaire/answers?framework=soc2" -H "Authorization: Bearer $TOKEN_A" -w "\nHTTP_STATUS:%{http_code}\n" --max-time 15
```

### E10. Tenant isolation (the blocker)
```
curl -sS -X POST "$BASE_URL/api/auth/signup" -H "Content-Type: application/json" -d '{"email":"evidence-b@shieldstack.dev","password":"EvidencePass123!","tenant_name":"Evidence Tenant B"}' --max-time 15 > /dev/null
TOKEN_B=$(curl -sS -X POST "$BASE_URL/api/auth/login" -H "Content-Type: application/json" -d '{"email":"evidence-b@shieldstack.dev","password":"EvidencePass123!"}' --max-time 15 | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")
date -u
curl -sS "$BASE_URL/api/scans/$SCAN_ID" -H "Authorization: Bearer $TOKEN_B" -w "\nHTTP_STATUS:%{http_code}\n" --max-time 15
# EXPECT: 404, NOT 403, NOT 200
```

### E11. SSRF (blocker)
```
curl -sS -X POST "$BASE_URL/api/scans" -H "Authorization: Bearer $TOKEN_A" -H "Content-Type: application/json" -d '{"target_url":"http://127.0.0.1"}' -w "\nHTTP_STATUS:%{http_code}\n" --max-time 15
curl -sS -X POST "$BASE_URL/api/scans" -H "Authorization: Bearer $TOKEN_A" -H "Content-Type: application/json" -d '{"target_url":"http://169.254.169.254/latest/meta-data"}' -w "\nHTTP_STATUS:%{http_code}\n" --max-time 15
# EXPECT: 400 both
```

### E12. Rate limit
```
for i in 1 2 3 4 5 6; do
  curl -sS -X POST "$BASE_URL/api/auth/login" -H "Content-Type: application/json" -d '{"email":"evidence-a@shieldstack.dev","password":"wrong"}' -D - -o /dev/null -w "ATTEMPT:$i STATUS:%{http_code}\n" --max-time 15
done
# EXPECT: 6th returns 429 with Retry-After header
```

### E13. CORS
```
curl -sS -i -X OPTIONS "$BASE_URL/api/auth/login" -H "Origin: https://1bc2a054.shieldstack-client.pages.dev" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: content-type" --max-time 15
# EXPECT: Access-Control-Allow-Origin: https://1bc2a054.shieldstack-client.pages.dev (exact) + Access-Control-Allow-Credentials: true
```

### E14. Audit log
```
psql "$DATABASE_URL" -c "SELECT tenant_id, action, resource_type, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 10;"
```

### E15. Secret hygiene
```
grep -rInE "(sk-[a-zA-Z0-9]{20,}|postgres://[^ ]+:[^ ]+@|ghp_[a-zA-Z0-9]{20,})" --exclude-dir=node_modules --exclude-dir=.git . ; echo "EXIT:$?"
# EXPECT: EXIT:1 (no matches)
```

### E16. Zod strict
```
curl -sS -X POST "$BASE_URL/api/auth/signup" -H "Content-Type: application/json" -d '{"email":"z@z.com","password":"Pass1234!","tenant_name":"Z","extra":"x"}' -w "\nHTTP_STATUS:%{http_code}\n" --max-time 15
# EXPECT: 400 naming unknown key
```

## PART 4 — Failure runbook

- If `wrangler deploy` fails with "Authentication error": run `npx wrangler login` and retry.
- If deploy fails with "Could not connect to Cloudflare": the network is blocking outbound to Cloudflare. Try from a personal laptop on residential internet, or push to GitHub and let a GitHub Actions runner deploy.
- If deploy succeeds but curl times out: the Workers route is not live. Check Cloudflare dashboard → Workers & Pages → shieldstack-api → Settings → Triggers → route is `*.workers.dev` enabled.
- If curl returns 500: run `npx wrangler tail` in a second terminal, hit the endpoint, paste the logged error.
- If Neon connection fails: confirm `DATABASE_URL` uses the pooled string (`-pooler` in hostname) and includes `?sslmode=require`.
- If tenant isolation returns 200: stop everything. That is a security breach in the built code — do not send investor links until fixed.

## PART 5 — Frontend fallback if backend cannot deploy today

If you cannot deploy the backend within 24 hours, make the live frontend not look broken:
- Add a top banner on `app/login` and `app/signup`: "Backend deploy in progress — request access at founder@shieldstack.dev".
- Disable form submit buttons with a tooltip "Coming soon".
- Do NOT send the frontend URL to investors until the backend is live. A dead signup form is worse than no link.

## Checklist table

| Step | Command | Expected output | [ ] |
|------|---------|-----------------|-----|
| Pre-flight 1 | `npx wrangler whoami` | Cloudflare account email + ID | [ ] |
| Pre-flight 2 | Copy Neon pooled string | `postgresql://...-pooler...` | [ ] |
| Pre-flight 3 | `psql "$DATABASE_URL" -f ...` | 6 tables created | [ ] |
| Pre-flight 4 | `openssl rand -base64 48` | 64-char string | [ ] |
| Deploy 6 | `npx wrangler secret put ...` | Secret stored | [ ] |
| Deploy 7 | `npx wrangler deploy` | "Published shieldstack-api" + URL | [ ] |
| Deploy 8 | `curl -i ... /api/auth/login` | HTTP 401 or 400, not 500 | [ ] |
| Deploy 9 | `npx tsx scripts/seed-demo.ts` | tenants >= 2 | [ ] |
| Deploy 10 | Set NEXT_PUBLIC_API_URL on Pages | Frontend calls workers.dev URL | [ ] |
| Evidence E1 | `npx tsc --noEmit` | EXIT:0 | [ ] |
| Evidence E2 | `npx wrangler deploy --dry-run` | EXIT:0 | [ ] |
| Evidence E3 | `psql -c "\dt"` | 6 tables listed | [ ] |
| Evidence E4 | `psql -c "SELECT count..."` | tenants>=2, scans>=2, answers>=20, tasks>=16 | [ ] |
| Evidence E5 | `curl -X POST /api/auth/signup` | HTTP 201 + token + tenantId | [ ] |
| Evidence E6 | `curl -X POST /api/auth/login` | HTTP 200 + token | [ ] |
| Evidence E7 | `curl -X POST /api/scans` | HTTP 202 + scanId | [ ] |
| Evidence E8 | Poll /api/scans/:id | status=complete, findings>=1 | [ ] |
| Evidence E9 | `curl ... /questionnaire/answers` | HTTP 200, answers>=1, source=template | [ ] |
| Evidence E10 | Tenant B GETs Tenant A scan | HTTP 404, NOT 403, NOT 200 | [ ] |
| Evidence E11 | SSRF curl (127.0.0.1, 169.254) | HTTP 400 both | [ ] |
| Evidence E12 | 6 rapid logins | 6th returns 429 + Retry-After | [ ] |
| Evidence E13 | CORS OPTIONS | Access-Control-Allow-Origin exact match | [ ] |
| Evidence E14 | `psql -c "SELECT ... audit_logs"` | >= 3 rows for Evidence Tenant A | [ ] |
| Evidence E15 | `grep -rInE ...` | EXIT:1 (no matches) | [ ] |
| Evidence E16 | `curl ... signup extra=x` | HTTP 400 naming unknown key | [ ] |

# ShieldX Client Deploy — Manual (Pages not connected to GitHub)

The Paddle overlay requires NEXT_PUBLIC_PADDLE_CLIENT_TOKEN and NEXT_PUBLIC_PADDLE_ENV to be baked into the JS bundle at build time. `wrangler pages deploy out` uploads a pre-built directory — Pages dashboard env vars are NOT applied. So every manual deploy must use the inline env prefix:

  cd ~/saas/client
  NEXT_PUBLIC_PADDLE_CLIENT_TOKEN=test_6066b7779a8100ce7a75b107fe7 NEXT_PUBLIC_PADDLE_ENV=sandbox npm run build
  npx wrangler pages deploy out --project-name=shieldex-client --branch=main

Verify the token is embedded after deploy:
  curl -sS https://shieldex.dev/dashboard/billing | grep -o 'chunks/[a-z0-9_]*\.js' | sort -u | head -3
  curl -sS "https://shieldex.dev/_next/static/chunks/<chunk>" | grep -c 'test_6066b7779a8100ce7a75b107fe7'
  Expected: 1+ occurrence in the chunk.

If the token is missing from the chunk, the Paddle overlay will not open and the Upgrade button will show the error "Paddle checkout URL missing. Contact founder@shieldstack.dev." — that is the fail-safe. Do not ship the deploy in that state.

Future fix (optional): connect Cloudflare Pages to GitHub (Pages dashboard → Settings → Builds & deployments → Connect to Git). Then Pages will build with the env vars from the Pages dashboard (Production + Preview), and manual inline builds are no longer needed. This is a founder action — one click in the dashboard.

# Worker deploy
  cd ~/saas && npx wrangler deploy --name shieldstack-api

# Verify after both deploys
  curl -sS -o /dev/null -w "BILLING:%{http_code}\n" https://shieldex.dev/dashboard/billing
  curl -sS -X POST https://shieldstack-api.shieldstalk.workers.dev/api/billing/checkout-session \
    -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
    -d '{"plan":"starter"}' -w "\nHTTP:%{http_code}\n"
  Expected: HTTP 200 with {"url":null,"transaction_id":"txn_..."} (default payment link is rejected, overlay path is used).

# Client deploy — AUTOMATIC (Git integration, current)

Push to main → Cloudflare Pages builds with the dashboard env vars → deploys to out/ → https://shieldex.dev.

Build config (set once via API):
  build_command: npm run build
  destination_dir: out
  root_dir: client

Env vars (Production + Preview):
  NEXT_PUBLIC_PADDLE_CLIENT_TOKEN = test_6066b7779a8100ce7a75b107fe7
  NEXT_PUBLIC_PADDLE_ENV = sandbox
  NEXT_PUBLIC_API_URL = https://shieldstack-api.shieldstalk.workers.dev

# Manual deploy — FALLBACK ONLY (do not use when Git integration is live)

If you must bypass Git (e.g. hotfix without commit):
  cd ~/saas/client
  NEXT_PUBLIC_PADDLE_CLIENT_TOKEN=test_6066b7779a8100ce7a75b107fe7 NEXT_PUBLIC_PADDLE_ENV=sandbox npm run build
  npx wrangler pages deploy out --project-name=shieldex-client --branch=main

Note: manual deploy still requires the inline env prefix because wrangler pages deploy does not apply dashboard env vars.
