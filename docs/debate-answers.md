# ShieldX Debate Answers

| Question | ShieldX answer | Evidence | Status |
|---|---|---|---|
| How many paying customers do you have? | Not verified. No paying customer is confirmed in the evidence pack. | — | not built (founder must supply invoice or Stripe record) |
| What is monthly recurring revenue? | Not verified. MRR is not tracked in the evidence pack. | — | not built |
| What is customer acquisition cost? | Not verified. CAC is not in the evidence pack. | — | not built |
| What is customer lifetime value? | Not verified. LTV is not in the evidence pack. | — | not built |
| What is customer churn rate? | Not verified. Churn is not in the evidence pack. | — | not built |
| Has an independent penetration test been done? | No. A pentest script exists in `scripts/` but there is no independent report. | — | not built; customer responsibility to commission one |
| Are you SOC 2 attested? | No. ShieldX is pre-audit and has no SOC 2 report for itself. We provide a SOC 2 readiness checklist. | `/security` page statement; `docs/POSITIONING.md` | not built (pre-audit); customer remains responsible for their own certification |
| What is the software bill of materials? | `docs/sbom-server.json` and `docs/sbom-cli.json` list dependencies. | E15, docs/sbom-server.json, docs/sbom-cli.json | verified |
| Is there a vulnerability disclosure program? | Yes. `SECURITY.md` has contact, scope, 90-day window, and safe harbor. | E17, SECURITY.md | verified |
| Can ShieldX detect BOLA/IDOR? | No. Not built. BOLA/IDOR testing is customer responsibility or a manual test. A01 checks only probe exposed admin/debug paths. | `src/lib/scanner/checks/a01-access.ts` | not built; customer responsibility |
| Can ShieldX test authenticated apps? | No. Fetch-based unauthenticated checks only. | `src/lib/scanner/index.ts` and check files | not built; customer responsibility |
| What are the ten OWASP checks? | A01 access, A02 crypto/HSTS, A03 injection reflection, A04 insecure design, A05 misconfiguration headers, A06 exposed manifests, A07 auth cookie flags, A08 integrity, A09 debug endpoints, A10 SSRF. A04/A08/A10 are fetch-based probes, not full DAST. | `src/lib/scanner/checks/` | verified |
| Do scans replace a penetration test? | No. Scans are automated fetch-based checks and do not constitute a penetration test or a complete security assessment. | Work/Footer/security/pricing/docs disclaimers; CLI PR comment | verified as scope limit; pentest is customer responsibility |
| What is the false-positive rate? | Internal benchmark on 10 mock targets: 1 FP out of 11 findings; not an independent measurement. | `docs/evidence-pack.md` (E19 internal benchmark) | verified as internal only; not independent |
| What is the detection accuracy on real apps? | Internal Juice Shop run: TP=4, FP=1, FN=4 on known paths. Not an independent measurement. Coverage is limited to fetch-based checks. | E19 / E19b in `docs/evidence-pack.md` | verified as internal only |
| What are data residency, retention, and deletion policies? | Data is stored in Neon Postgres in us-east-1. `DELETE /api/tenants/me` deletes tenant-scoped rows. No EU residency option today. | `src/routes/tenants.ts`, `docs/security-posture.md` | verified; EU residency not built |
| How is billing handled? | Paddle checkout and webhook; 503 until PADDLE_API_KEY is set; no card is charged without the founder setting the key. | `src/routes/billing.ts`, `docs/POSITIONING.md` | not built (founder must set Paddle keys) |
| What third-party dependencies are used? | Runtime dependencies are listed with versions and purpose. | `docs/third-party-deps.md` | verified |
| Are passwords hashed and are tokens signed safely? | Passwords use bcrypt. JWTs are signed HS256 with the algorithm pinned. | `src/routes/auth.ts`, `src/middleware/auth.ts` | verified |
| Are baseline HTTP security headers set on the API? | Yes, set in the server entry where implemented (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, CSP). | `server/src/index.ts`; root worker headers may differ and must be checked before claiming | verified for listed server entry only |
| Is the rate limiter consistent? | The login rate limiter uses a Cloudflare binding with a fixed key and returns 429 with Retry-After. | E12 | verified |
| Are unsafe scan targets blocked? | Yes. Localhost, private IP ranges, and metadata IPs are rejected with `unsafe_target`. | E11, `src/routes/scans.ts`, `src/lib/scanner/ssrf-guard.ts` | verified |
| Do scans finish with status complete? | Scans run synchronously in the POST handler and store findings with status `complete` or `partial`. | E7/E8, `src/routes/scans.ts` | verified |
| Can questionnaire answers be auto-filled? | Yes, from a template library with a 0–100 template match score and `source='template'`. No ML or AI model is used. Answers are starting points, not verified claims. | E9, `src/lib/confidence.ts`, `src/routes/questionnaire.ts` | verified |
| Is the questionnaire score a measure that the control exists? | No. It is a template-match heuristic (keywords, similarity, length). Review every answer before submitting to a buyer. | `src/lib/confidence.ts`, disclaimer in `QuestionnaireCard.tsx` | verified as heuristic; control existence is customer responsibility |
| Are there audit logs for tenant actions? | `audit_logs` table exists for auth and tenant writes; the trust layer adds tenant-scoped `trust_events`. | E3/E4, migrations 002/003 | verified |
| How does tenant isolation work? | Application-level: every SQL query is required to filter `tenant_id` from the JWT; the `query()` guard throws if tenantId is missing. There is no Postgres RLS policy. | `src/lib/db.ts`, route handlers | verified as application-level filtering; future async jobs/admin tools not covered |
| Do you encrypt data at rest and in transit? | TLS in transit via Cloudflare and encryption at rest by Neon Postgres. ShieldX does not use customer-managed keys today. | `docs/security-posture.md` | verified as provider-managed; CMK not built |
| Is ShieldX HIPAA compliant? | No claim of HIPAA compliance for ShieldX. We provide a HIPAA readiness checklist; the customer remains responsible for their own compliance. | `/security` page statement | not built for ShieldX; customer responsibility |
| What is the Trust Score based on? | Only stored data: latest scan findings count by severity, template answer count, and compliance tasks done/total. It is not a security rating. | `src/routes/trust.ts`, `TrustScoreCard.tsx` | verified |
| Does the public Trust Center expose findings or PII? | No. Only counts, severity totals, and timestamps, and only when the tenant opts in (`public_trust`, default false). | `src/routes/trust.ts`, `SettingsCard.tsx`, `/trust` | verified |
| What is the moat? | No proprietary detector yet. Current advantages: distribution via CLI + PR comments, evidence history, tenant-isolated Postgres. | `packages/cli/src/index.ts`, migration 003, `src/lib/db.ts` | verified as current advantages; no proprietary tech claimed |
| Does the CLI fix findings automatically? | Only A05 missing-header findings, via a PR that edits `next.config.js` or `vercel.json`. Other categories get a manual "Suggested fix" line. | `packages/cli/src/index.ts` | partial (A05 only); other fixes not built |
| Is there AI or ML in ShieldX? | No. Questionnaire answers are template-based (`source='template'`). No model exists. | `src/lib/confidence.ts` | not built; do not claim |
| Does ShieldX monitor continuously in real time? | No. Scans run on demand. | `src/routes/scans.ts` | not built |
| Does ShieldX hold an ISO 27001 attestation? | No. ShieldX is pre-audit. | `/security` page statement | not built |
| Does ShieldX assess AI model security? | No. AI Inventory v1 is a structured inventory only; it records provider, model, data classes, human review, and agent permissions. It does not assess the model, prompt injection, or provider security. | `src/routes/ai-systems.ts`, `client/app/dashboard/components/AiInventoryCard.tsx` | partial; structured input only |
| What is the Trust Passport? | A printable summary of data ShieldX stores for that tenant. Not a compliance certificate. | `src/routes/passport.ts`, `src/lib/passport-pdf.ts` | partial |

| Does ShieldX parse the vendor's trust center? | Yes. POST /api/vendors/:id/fetch-trust reads .well-known/security.txt and /trust and /security and /security.txt for sub-processors, certifications and security-contact. It does not verify those certifications. | new feature | verified as implemented |
| Can a buyer verify the answers? | They can see only answers the tenant marked approved, plus a disclaimer. ShieldX does not verify the answers. The buyer can request evidence from the tenant directly. | new feature | verified as implemented |
| Is there a daily scan cap? | Yes. free 1/day, starter 25/day, growth 200/day, enterprise unlimited. Enforced before the monthly plan limit. | src/routes/scans.ts | verified as implemented |
| Is there a share link cap? | Yes. 10 active links max per tenant. Enforced in POST /api/share-links. | src/routes/share-links.ts | verified as implemented |
| Is there a circuit breaker for scan targets? | Yes. 3 failures in 10 min blocks the target for 10 min (429 target_temporarily_blocked). | src/lib/circuit-breaker.ts | verified as implemented |

| Are questionnaire answers reviewed before export? | Yes. Batch answers are drafts. Only answers the customer marks approved are exported for use with a buyer. ShieldX does not verify the truth of any answer. | new feature | verified as implemented |

## Four new features (December 2026)

### Do This Next card
- Card at the top of /dashboard reads GET /api/actions and shows the single highest-impact open action in plain English.
- Impact score badge with color coding: 90+ red, 70–89 orange, 50–69 amber, <50 gray.
- One-line plain-English reason: "This is the highest-impact thing you can fix right now because [reason from the API]."
- Primary button routes to the relevant page based on action_type (fix_header → /dashboard/scans?focus=<scan_id>; complete_task → /dashboard/compliance; review_questionnaire → /dashboard/questionnaire).
- Secondary "Dismiss" button calls POST /api/actions/:id/dismiss {reason:"not now"}.
- Link "See all 20 actions →" to /dashboard/actions (full ranked list).
- Empty state: "No open actions. Run a scan or add a compliance task."
- Answers Sprinto complaint: "a short and direct hint on how every check will be solved."

### Guided mode toggle
- Toggle in /dashboard/settings called "Guided mode — show one action at a time."
- When guided_mode is true (stored on tenants.guided_mode, PATCH /api/tenants/me):
  - /dashboard shows ONLY: the top action card, Trust Score, and a "Show full dashboard" button.
  - Everything else hidden behind "Show full dashboard".
  - Sidebar shows a "Guided mode" badge.
- Answers Drata complaint: "documentation makes assumptions about the user's GRC knowledge" and Vanta's "steep learning curve without compliance expertise."

### Pause and downgrade UI
- "Plan flexibility" section on /dashboard/billing with "Pause account" and "Downgrade to Free" buttons.
- Pricing page: "Pause for up to 6 months. Downgrade to Free. Your data stays." with link to /refunds.
- Answers Drata's #1 complaint: "we requested a temporary pause... were told this was not possible. We also were not offered a downgrade."

### Confirmed vs candidate findings
- Scanner findings include boolean `confirmed` field with per-OWASP classification rules.
- Trust Score counts ONLY confirmed findings.
- Findings by severity card shows two rows: "Confirmed" and "Candidates (review)".
- Scan detail page groups findings: Confirmed Findings (top), Candidate Findings (collapsed under "Review candidates — these may be false positives" toggle).
- API returns `confirmed` on every finding in GET /api/scans/:id.
- Answers Snyk's #1 complaint: "finding noise and false positives... teams describe spending real effort triaging" and Sprinto's "noisy items still need hands-on cloud review."
- Constraint: Do not claim "false positive elimination" — only "confirmed vs candidate" classification. Do not claim "fixes all noise" — only "surfaces confirmed findings first and collapses candidates for review."

## Auth Hardening (December 2026)

- MFA is TOTP only (no WebAuthn yet). Available on all plans.
- Email verification requires Resend configured (RESEND_API_KEY). If unset, signup still succeeds with email_not_configured response.
- Refresh token rotation is now active: login returns {token, refresh_token, user}. Refresh tokens rotate on use; reuse detection revokes all sessions.
- Login sessions are rotatable and revocable via /api/auth/sessions.