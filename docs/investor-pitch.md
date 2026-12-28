# ShieldX - Investor Pitch

## Problem
SaaS startups face security and compliance work before enterprise deals:
- 36% of founders report difficulty converting prospects due to security concerns (source needed; treat as unverified until cited)
- Multi-tenancy data leakage is a top cyber threat
- Compliance readiness work (SOC 2, GDPR, HIPAA) takes time and money small teams do not have
- OWASP Top 10 vulnerabilities affect many web apps

## Solution
ShieldX is a multi-tenant SaaS security readiness platform that:
- Runs 10 fetch-based OWASP checks (not a penetration test)
- Provides template questionnaire answers with a 0–100 template match score
- Tracks SOC 2, GDPR, and HIPAA readiness checklists (ShieldX is not an auditor and does not certify compliance)
- Scopes every SQL query by tenant_id from the JWT
- Provides a CLI that posts findings as a PR comment

## Market Size
- Global SaaS market: $247B (2025)
- SaaS security market: $8.5B (2025), growing 25% YoY
- Compliance automation market: $3.2B (2025)
- TAM: $15B+ by 2028
(Figures are market estimates, not ShieldX traction.)

## Business Model
- Freemium: 1 scan/month free
- Pro: $299/month flat rate (current pricing page)
- Enterprise: contact founder (not built yet)
- Target (not a result): 10 paying customers by day 90

## Traction
- MVP built by a solo founder
- Seven fetch-based OWASP checks integrated
- Deployed on Neon (Postgres) + Cloudflare (Workers/Pages)
- No paying customers or independent audits yet

## Team
- Solo founder with full-stack + security expertise
- Building in public, seeking seed round

## Ask
- Raising $500K seed round
- 18 months runway
- Key hires: security engineer, growth marketer
- Target: $1M ARR by Q4 2027

## Current Advantages
- Distribution through developer-native delivery (CLI + PR comments)
- Evidence history stored per tenant
- Tenant-isolated Postgres queries
- Honest scope: no proprietary detector claimed yet
