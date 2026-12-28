# Roadmap

## Year 1
- Launch scanner with OWASP Top 10 checks
- Free 1 scan/month for founders
- Readiness verdict card (0-5 score)
- Trust Center generator v1
- Dashboard: Verdict → DoThisNext → TrustScore

## Year 2
- Framework add-ons: ISO 27001, HIPAA, PCI DSS, NIST CSF
- Buyer-share: public Trust Center links
- Share links for questionnaire deflection
- AI Inventory v1

## Year 3
- Multi-tenant isolation improvements
- Advanced compliance task tracker
- Real-time scan feedback

## Year 4
- Full audit log and error tracking
- Neon branch-per-PR workflow
- Enterprise SSO and team roles

## Two-sided positioning roadmap
- Q1: Founder self-test surface (ReadinessVerdictCard)
- Q2: Framework add-ons callout on pricing
- Q3: "How founders use ShieldX" homepage section
- Q4: Full two-sided positioning docs update

## Trillion-dollar sequence
- Phase 1: Questionnaire pain (answer the questionnaire your customer sent you)
- Phase 2: Trust Center deflection (share a link, not a spreadsheet)
- Phase 3: Framework expansion (add frameworks buyers ask for)
- Phase 4: AI governance (AI inventory + questionnaire assistant)
- Phase 5: Trust Network (bottom-up distribution loop)

## Trillion-dollar math
At 1% of the $53.48B SOC 2 market + $1.20B questionnaire automation market by 2034:
- ShieldX revenue target = $1B+
- At 18.9x multiple = $19B valuation

## Continuous Verification v2 — BUILT (Round 5)

Not built before Round 5: post-scan finding diff and diff-only alerting.

Built in scope:
- Migration `031_scan_diffs.sql` stores `scan_diffs` rows per tenant/scan/previous scan.
- Scans compare findings by `(owasp_category, endpoint)` against the previous scan for the same tenant and `target_url`. Severity changes stay in `still_open` with metadata, not counted as new.
- `POST /api/scans` and scheduled scans (`POST /api/schedules/:id/run` + cron) write the diff and return counts.
- `GET /api/scans/:id/diff` returns counts; `?details=true` returns full new, fixed, and still-open findings. First scan returns `has_previous: false` with zero counts.
- Alert channels use the existing `min_severity` filter. Alerts fire only for new findings on later scans; the first scan alerts all findings. No alert fires when `new_count === 0`.
- `ScanDiffPanel` renders on scan detail. `/dashboard/schedules` lists schedules with last diff, latest scan link, and a Run now action.

Compatibility: existing `GET /api/scans/:id` response is unchanged. `POST /api/scans` keeps all existing fields and adds a `diff` object.

Still not built (next candidates): Trust Network v2 vendor links, Questionnaire Library telemetry.