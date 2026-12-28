# ShieldX Positioning

## One offer
Answer the questionnaire your customer sent you — in minutes, with evidence.

## One audience
SaaS companies whose customers ask for security proof.

## One primary action
Start free.

## Vanta/Drata benchmarks
- Vanta: $10M ARR (2021) → $300M ARR (2026) → $4.15B valuation
- Drata: $100M ARR in 4 years, 8,000+ customers, 2M questionnaire questions processed
- SOC 2 market: $5.84B (2025) → $53.48B (2034) at 27.9% CAGR
- Security questionnaire automation: 23.3% CAGR, driven by third-party obligations and Trust Center deflection
- 39% of organizations lack dedicated SaaS security personnel

## Trillion-dollar sequence
Phase 1: Questionnaire pain (answer the questionnaire your customer sent you)
Phase 2: Trust Center deflection (share a link, not a spreadsheet)
Phase 3: Framework expansion (add frameworks buyers ask for)
Phase 4: AI governance (AI inventory + questionnaire assistant)
Phase 5: Trust Network (bottom-up distribution loop)

## Trillion-dollar math
At 1% of the $53.48B SOC 2 market + $1.20B questionnaire automation market by 2034:
- ShieldX revenue target = $1B+
- At 18.9x multiple = $19B valuation

## FOUNDER-SIDE POSITIONING LIVE
Hero now names the customer ask; self-test retained as a feature; primary CTA Start free.

COPY REPOSITIONED: hero now names the customer ask; self-test retained as a feature; primary CTA Start free.

TRILLION-DOLLAR LAYER BUILT: DeflectionHeroCard as top metric, Questionnaire Inbox as core workflow, Trust Center preview-as-buyer, Readiness label, AI questionnaire assistant, Trust Network directory. READY for the first customer.

ShieldX publishes its own pentest at /security/pentest — 9 findings, all fixed, 4 accepted tradeoffs. This is the credibility asset for outreach.
## Free pilot offer

Free 30-day pilot as the top-of-funnel offer. One call at the end. Auto-downgrade, no card.

## Three pilot audiences

Three audiences for the free 30-day pilot: founders self-testing, buyers who need to open a Trust Center, and auditors who need a read-only evidence room. The auditor role is read-only, scoped to the tenant, expires in 90 days, and revokable.

## Continuous verification v2 live (Round 5)

Scheduled scans now answer "what changed since last scan?" instead of repeating the same list. Each repeat scan compares findings by `(owasp_category, endpoint)` and shows new, fixed, and still-open counts on scan detail. Alerts fire only for new findings, so a quiet target does not send repeated alerts.

Honest scope: the diff compares stored scan findings for the same tenant and target URL. It does not run a live re-check of a removed finding. A severity change stays still open and is noted, not counted as new. The first scan on a target has no diff. Existing scans API fields are unchanged; the new diff data is additive.

## Billing checkout

Billing: Paddle overlay checkout. The overlay opens on Starter and Growth plans from /dashboard/billing and /pricing. The Worker returns {url: null, transaction_id} because Paddle's API returns the default payment link URL, not a hosted checkout URL; the frontend uses the overlay with the transaction_id. Requires NEXT_PUBLIC_PADDLE_CLIENT_TOKEN embedded at build time.
