# Incident Response Runbook

## (a) Worker 5xx spike

**Detection:** Cloudflare dashboard → Workers → shieldstack-api → Metrics shows 5xx rate > 1%. Or logs show `level:error` events.

**Immediate action:**
1. Check Cloudflare Workers logs for the error event.
2. Identify the route from the `path` field in the log line.
3. If a recent deploy caused it, roll back: Cloudflare dashboard → Workers → shieldstack-api → Deployments → select previous version → **Rollback**.

**Verification:**
```bash
curl -sS -o /dev/null -w "HTTP:%{http_code}\n" https://shieldstack-api.shieldstalk.workers.dev/healthz
```

**Rollback path:** Cloudflare dashboard → Workers → shieldstack-api → Deployments → Rollback to previous version.

## (b) DB connection failures

**Detection:** `/readyz` returns 503 with `checks.db: "fail"`. Or logs show `level:error` with `event: "route_error"` and DB connection errors.

**Immediate action:**
1. Check Neon console → project status. Is the database suspended or over quota?
2. If suspended, resume the project in the Neon console.
3. If over quota, check Neon billing and upgrade or reduce usage.

**Verification:**
```bash
curl -sS https://shieldstack-api.shieldstalk.workers.dev/readyz
```
Expected: `{"ok":true,"checks":{"db":"ok","scanner":"ok"}}`

**Rollback path:** No code rollback needed. Restore DB from Neon PITR if data is corrupted (see runbook-backup.md).

## (c) Scanner unavailable (502 scanner_unavailable)

**Detection:** Scans return 500 with `scan_failed` or logs show scanner errors.

**Immediate action:**
1. Check if the target URL is reachable from outside (e.g., curl the target).
2. Check if the circuit breaker has blocked the target (3 failures in 10 min).
3. If the scanner binding is missing, check `wrangler.toml` and redeploy.

**Verification:**
```bash
curl -sS https://shieldstack-api.shieldstalk.workers.dev/readyz
```

**Rollback path:** Redeploy previous worker version from Cloudflare dashboard.

## (d) Leaked secret in git

**Detection:** Secret scanning alert, or manual review finds a key in a commit.

**Immediate action:**
1. Rotate the secret immediately (Cloudflare dashboard → Workers → shieldstack-api → Settings → Variables → update the secret).
2. Remove the secret from the git history (git filter-repo or BFG).
3. Force-push the cleaned history (only if the repo is private and you control all clones).

**Verification:**
```bash
curl -sS https://shieldstack-api.shieldstalk.workers.dev/healthz
```

**Rollback path:** If rotation breaks something, re-add the old secret (but only after confirming the leak is contained).

## (e) DDoS / abuse on the share endpoint

**Detection:** Cloudflare dashboard → Security → Events shows a spike in requests to `/api/share/*`. Or logs show many 429 responses.

**Immediate action:**
1. The share endpoint is rate-limited at 60 req/min per IP via `SHARE_RATE_LIMITER`.
2. If abuse continues, add a Cloudflare WAF rate-limiting rule for `/api/share/*` (e.g., 100 req/min per IP → block).
3. If a specific token is being abused, revoke it: `DELETE /api/share-links/:id` (tenant owner action).

**Verification:**
```bash
curl -sS -o /dev/null -w "HTTP:%{http_code}\n" https://shieldstack-api.shieldstalk.workers.dev/api/share/test
```
Expected: 404 (invalid token) or 429 (rate limited).

**Rollback path:** Remove the WAF rule if it blocks legitimate traffic.
