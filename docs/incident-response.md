# Incident Response Plan

## Detection Triggers
- Audit logs anomaly (spike in failed auth attempts)
- 5xx spike in Cloudflare Analytics
- Cloudflare alert on worker errors or binding failures
- Neon alert on connection pool exhaustion

## Containment
1. Rotate JWT_SECRET: `wrangler secret put JWT_SECRET` with new 64-char string from `openssl rand -base64 48`
2. Rotate DATABASE_URL: provision new Neon branch, update connection string via `wrangler secret put DATABASE_URL`
3. Revoke all JWTs: set tenants-wide `revoked_after` timestamp (POST /api/auth/revoke-all, founder builds endpoint)
4. Force password reset: require all users to set new password on next login

## Eradication
- Identify and patch the vulnerability
- Remove affected data or isolate compromised tenant
- Review audit_logs for scope of impact

## Recovery
- Restore from Neon PITR (confirm plan availability)
- Roll back worker: `npx wrangler versions deploy <version-id>@100%`
- Verify all endpoints return 200 on /healthz

## Post-Mortem Template
File: `docs/incidents/YYYY-MM-DD.md`
- Date and duration
- Root cause
- Impact (tenants affected, data exposed)
- Timeline
- Remediation actions
- Preventive measures