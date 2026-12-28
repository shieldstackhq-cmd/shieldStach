# ShieldX Threat Model

## Tenant Isolation Boundary
- **Boundary**: Every database query filters by `tenant_id` from the JWT.
- **Control**: `authMiddleware` extracts `tenantId` from JWT; all routes use parameterized queries with `tenant_id = ${tenantId}`.
- **Threat**: Cross-tenant data access (BOLA/IDOR).
- **Mitigation**: Tenant scoping on every route; no global queries without tenant filter.
- **Verification**: Create tenant A scan, request with tenant B token → 404.

## Scan SSRF Boundary
- **Boundary**: Scanner only fetches public URLs, not internal/private addresses.
- **Control**: `isSafeTarget()` rejects localhost, private IPs (10.x, 172.16-31.x, 192.168.x, 169.254.x), non-http protocols.
- **Threat**: SSRF via scan target or redirect.
- **Mitigation**: SSRF guard on scan creation; redirect following disabled (`redirect: "manual"`); each redirect target validated with `isSafeTarget`.
- **Verification**: POST /api/scans with http://127.0.0.1 → 400 unsafe_target.

## Auth Boundary
- **Boundary**: All auth endpoints use Zod validation, bcrypt (cost 10), JWT (HS256).
- **Control**: MFA (TOTP) available; account lockout after 5 failed attempts (15 min); session revocation on password reset.
- **Threat**: Brute force, credential stuffing, session hijacking.
- **Mitigation**: Rate limiting on auth endpoints; MFA step-up for sensitive operations; refresh token rotation with reuse detection.

## Share Link Boundary
- **Boundary**: Share links use hashed tokens, expire, and are rate-limited.
- **Control**: Token stored as SHA-256 hash; expiration enforced; view rate limit (60/min per IP).
- **Threat**: Unauthorized access to shared data; token leakage.
- **Mitigation**: Hashed tokens at rest; expiration; rate limiting.

## Webhook HMAC Boundary
- **Boundary**: Incoming webhooks verified with HMAC; outgoing webhooks validated with SSRF guard.
- **Control**: Incoming webhook signature verified with timing-safe comparison; outgoing webhook URLs validated with `isSafeTarget`.
- **Threat**: Forged webhooks; SSRF via webhook URL.
- **Mitigation**: HMAC verification on incoming; SSRF guard on outgoing URL creation.
## Feature Flag Boundary
- **Boundary**: Feature flags control access to risky/unshipped features.
- **Control**: All flags default false for unshipped features; admin-only PATCH endpoint; public endpoint exposes only non-secret flags.
- **Threat**: Unauthorized feature enablement; information disclosure of internal features.
- **Mitigation**: Admin role required for toggling; public endpoint returns only boolean enabled state, no descriptions or internal config.

## Audit Log Boundary
- **Boundary**: All write operations emit audit_logs rows.
- **Control**: auditLog() and logAudit() utilities insert rows; errors are swallowed to avoid breaking the request path.
- **Threat**: Missing audit trail for security-relevant actions.
- **Mitigation**: Audit calls added to auth, API keys, webhooks, alerts, schedules, tenants, share links, and other write paths.
