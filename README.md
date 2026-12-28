# ShieldStack

> Before Paddle checkout works, create a default payment link in Paddle Dashboard → Checkout → Checkout Settings. Without it, POST /api/billing/checkout-session returns 502 with the exact Paddle message ("no default payment link has been set"). - SaaS Security & Compliance Platform

## Overview
ShieldStack is a multi-tenant SaaS security readiness platform for 1–50 person SaaS teams. It provides template questionnaire answers, seven fetch-based OWASP checks per scan, tenant-isolated Postgres, a CLI that posts findings as PR comments, and SOC 2 / GDPR / HIPAA readiness checklists.

Automated scans are not a penetration test or a complete security assessment. ShieldX is pre-audit and does not claim SOC 2 attestation, HIPAA compliance, or ISO 27001 certification for itself. See `docs/POSITIONING.md` and `docs/ROADMAP.md`.

## Which codebase is deployed

The Cloudflare Worker is built from `~/saas/src/`. `~/saas/_legacy_server/` is a legacy Node/Express codebase retained for reference only. All deploys are from the repo root (`~/saas`).

```bash
export NODE_OPTIONS="--dns-result-order=ipv4first"
cd ~/saas && npx wrangler deploy
```

Do NOT deploy from `~/saas/_legacy_server/` or `~/saas/server/` — those trees are stale and lack the new routes.

## Architecture
- **Frontend**: Next.js (deployed on Cloudflare Pages)
- **Backend**: Hono (deployed on Cloudflare Workers)
- **Database**: Neon Postgres (serverless, autoscaling)
- **Scanner**: Seven fetch-based OWASP checks (A01, A02, A03, A05, A06, A07, A09)

## Live URLs
- **Frontend:** https://shieldex.dev
- **Database:** Neon Postgres (us-east-1)

## Quick Start

### Prerequisites
- Node.js 20+
- Docker (for local Postgres)
- Cloudflare account (for deployment)
- Neon account (for database)

### Local Development

```bash
# Start database
docker compose up -d

# Start backend
cd _legacy_server && npm install && npm run dev  # legacy Node/Express; not deployed

# Start frontend
cd client && npm install && npm run dev
```

### Environment Variables

**Server (.env):**
```
DATABASE_URL=postgresql://... (Neon connection string)
JWT_SECRET=change-me
PORT=8787
```

**Client (.env.local):**
```
NEXT_PUBLIC_API_URL=http://localhost:8787
```

## Deployment

### Neon (Database)
1. Create a Neon project at https://neon.tech
2. Copy the connection string to `DATABASE_URL`
3. Apply migrations in `migrations/` (001, 002, 003)

### Cloudflare Workers (Backend)
```bash
cd ~/saas && npx wrangler deploy
```

### Cloudflare Pages (Frontend)
```bash
cd client
npm run build
npx wrangler pages deploy out --project-name=shieldex-client
```

## OWASP Checks Implemented

| OWASP | Control | Implementation |
|-------|---------|----------------|
| A01 Broken Access Control | Exposed admin/debug endpoint checks | `src/lib/scanner/checks/a01-access.ts` |
| A02 Cryptographic Failures | HSTS / transport header checks | `src/lib/scanner/checks/a02-crypto.ts` |
| A03 Injection | Canary injection reflection probes | `src/lib/scanner/checks/a03-injection.ts` |
| A05 Security Misconfiguration | Security header checks | `src/lib/scanner/checks/a05-misconfig.ts` |
| A06 Vulnerable Components | Exposed manifest probing | `src/lib/scanner/checks/a06-components.ts` |
| A07 Authentication Failures | Auth cookie flag checks | `src/lib/scanner/checks/a07-auth.ts` |
| A09 Logging Failures | Exposed debug endpoint checks | `src/lib/scanner/checks/a09-logging.ts` |

A04, A08, and A10 are not implemented as checks.

## Trust Layer (v1)
- `POST /api/trust/score` — score from stored scans, template answers, and checklist progress
- `GET /api/trust/events?limit=50` — tenant-scoped evidence timeline
- `GET /api/trust/public/:slug` — read-only Trust Center, only when tenant opts in
- `PATCH /api/tenants/me` — `{ "public_trust": true | false }` opt-in toggle (default false)
- Migration `migrations/003_trust.sql` adds `trust_events` and `tenants.public_trust`

## Docs
- `docs/POSITIONING.md` — what ShieldX is, is not, and how to defend each claim
- `docs/ROADMAP.md` — strategy items not yet built (status: not built / partial)
- `docs/debate-answers.md` — question / answer / evidence / status table

## Cloudflare Worker Secrets

Set these via `wrangler secret put <KEY>` before deploying:

```bash
# Required
wrangler secret put DATABASE_URL        # Neon pooled connection string
wrangler secret put JWT_SECRET          # At least 32 chars

# Optional — authenticated scanning + BOLA detection
wrangler secret put SCAN_CRED_KEY       # 32-byte base64 (generate: openssl rand -base64 32)
# Required for authenticated scanning and BOLA detection.
# Without it, POST /api/scan-credentials returns 503 scan_cred_key_not_configured.

# Optional — billing (Paddle)
wrangler secret put PADDLE_API_KEY         # Paddle live API key
wrangler secret put PADDLE_WEBHOOK_SECRET  # Paddle webhook signing secret
wrangler secret put PADDLE_PRICE_STARTER   # Paddle price ID (pri_...) for starter
wrangler secret put PADDLE_PRICE_GROWTH    # Paddle price ID (pri_...) for growth
wrangler secret put PADDLE_ENV             # "sandbox" or "live" (default: sandbox)
# Plan prices: starter $299/mo (29900), growth $999/mo (99900), enterprise custom.
# Checkout session endpoint returns 503 billing_not_configured until configured.

# Optional — email alerts
wrangler secret put RESEND_API_KEY      # Resend API key
# Without it, email alert channels are stored but delivery is skipped with
# status='skipped_no_key' in alert_deliveries. Slack and webhook channels work without it.

# Optional — GitHub PR comments
wrangler secret put GITHUB_TOKEN        # GitHub personal access token
```

## Plan changes for testing

The `__set-plan` debug endpoint has been removed. To change a tenant's plan for testing, use SQL directly:

```bash
DATABASE_URL="your-neon-connection-string" node --input-type=module -e "
import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
await sql\`UPDATE tenants SET plan = 'starter' WHERE id = 'your-tenant-id'\`;
console.log('Done');
"
```

A build-time guard refuses to start if DEBUG_KEY is set and ENVIRONMENT === 'production'.
DEBUG_KEY has been removed from wrangler.toml [vars].
