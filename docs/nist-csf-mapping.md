# ShieldStack NIST CSF Mapping

| Function | Feature | File:Line | E-number | Status |
|----------|---------|-----------|----------|--------|
| GOVERN | Multi-tenant governance with tenant_id isolation on all database queries; founder is sole Neon console user | src/lib/db.ts: — | E3/E4 | VERIFIED |
| IDENTIFY | Asset inventory via SBOM: sbom-server.json and sbom-cli.json generated; dependency list visible | docs/sbom-server.json, docs/sbom-cli.json | E15 | VERIFIED |
| PROTECT | Auth encryption: bcrypt password hashing + JWT HS256 signing; security headers (X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy, CSP) | auth.ts:7, src/index.ts:1-6 | E1/E13 | VERIFIED |
| DETECT | Rate limiter detects brute force: 429 on attempt 5 with Retry-After: 60; SSRF guard blocks unsafe URLs (127.0.0.1, 169.254.169.254) | server/src/middleware/rateLimit.ts:7-13, src/routes/scans.ts:40-53 | E12/E11 | VERIFIED |
| RESPOND | Incident response not yet implemented — no automated incident workflow | — | — | NOT YET |
| RECOVER | Neon PITR availability confirmed on plan; wrangler versions rollback command: `npx wrangler versions deploy <version-id>@100%` | Neon console, wrangler docs | — | VERIFIED |
## Auth Hardening Update (December 2026)

| Function | Feature | Status |
|----------|---------|--------|
| PROTECT (PR.AA) | MFA TOTP available on all plans; WebAuthn not yet built | VERIFIED |
| PROTECT (PR.AA) | Email verification requires Resend configured (RESEND_API_KEY) | VERIFIED |
| PROTECT (PR.AA) | Refresh token rotation active: login returns {token, refresh_token, user} | VERIFIED |
| PROTECT (PR.AA) | Login sessions are rotatable and revocable via /api/auth/sessions | VERIFIED |
| PROTECT (PR.AA) | Step-up auth for sensitive operations (API key creation, export, plan change, delete) | VERIFIED |
| DETECT (DE.CM) | Continuous monitoring via cron (scheduled scans) + audit logs for auth events | VERIFIED |
| RESPOND (RS) | Incident response runbook exists: docs/runbook-incident.md | VERIFIED |
