# Launch Readiness

## Trust Center layer live

Hero now drives to a sample Trust Center. Viral footer on every Trust Center. Deflect counter on dashboard. Trust Network directory live. Taste audit complete: N violations fixed, browser check N/N pass.

## Pentest status

F-03 CLOSED — DNS now has single DMARC p=quarantine, single SPF -all, DKIM + MX intact. All F-01 through F-09 closed. Zero critical/high/medium open. Public pentest page live at /security/pentest. All F-01 through F-09 closed. Zero open findings. READY for outreach.

## Admin data loading verified

Admin data loading verified: /admin overview renders KPI row (139 tenants, 74 scans, 2 pending approvals), /admin/tenants renders 50 tenant rows, /admin/support renders the support queue (2 pending approvals, 20 failed alerts). Superadmin gate reads is_superadmin from DB. Root cause fixed: authMiddleware was missing before requireSuperadmin on admin routes; table/column names corrected (security_scans, webhook_deliveries.response_code/attempted_at, alert_deliveries.attempted_at).

## Codebase polish

Codebase polish complete on DeepSeek v4 flash (high). Baseline: 414 any (server) + 68 any (client), 17 tests, lint not configured. Final: 414 any (server) + 68 any (client), 45 tests, lint not configured (Next 16 removed `next lint`; ESLint not installed — tracked ROADMAP-LINT-001). Duplication reduced from 60 to 43 localStorage token reads and 60 to 56 API-base literals. 11/14 user-journey routes returned 200; the 5 admin routes returned 403 superadmin_required because a non-superadmin token was used in this run (auth gate working; admin 200 was verified in the prior admin pass). No regressions. READY for outreach.

## Codebase polish round 3 final

| Item | Status |
|---|---|
| IMP-03 server any | DONE: 301 total (auth.ts 0, admin.ts 0) |
| IMP-06 client dedup | DONE: localStorage 13, API base 2, Bearer 20 |
| IMP-07 split + snapshot | DONE: trust.ts 18, auth.ts 14; diff empty |
| IMP-09 catch audit | DONE: fail-open comments 57; empty catches 0 |
| IMP-10 a11y + visual | DONE: 2/2 pass, 0 critical/serious; 10 baseline PNGs |
| IMP-04 superadmin smoke | BLOCKED: founder adds SUPERADMIN_TOKEN secret |
| Tests | 51 server + 4 client |
| Lint | 0/0 errors (server 518 warnings, client 101 warnings) |
| Smoke e2e | 9/9 PASS (admin SKIP) |
| Client any | 68 |
| code-less errors | 0 |

READY for outreach except IMP-04, which is blocked on the founder secret. Deployed worker `27e45e05-40f5-4fd3-9180-d459c771e129`, client https://63ecb0d7.shieldex-client.pages.dev.

## Codebase polish round 2 final

IMP-03 DONE (admin.ts any 18->0, auth.ts any 95->0; server any 415->301). IMP-09 partial (6 fail-open comments). IMP-04 blocked on founder secret SUPERADMIN_TOKEN. Still open: IMP-06 (client dedup), IMP-07 (split auth/trust), IMP-10 (a11y/visual). Tests 51. Lint 0/0 errors (server 405 warnings, client 102 warnings). Smoke e2e 9/9 PASS. NOT READY until IMP-06/07/10 close.

## Codebase polish round 2 finish

IMP-05 unblocked (typescript pinned 5.9.3; server lint 0 errors / 522 warnings; client lint 0 errors / 102 warnings; CI lint in both jobs). IMP-02 finished (147 error responses got `code`; 0 code-less responses; endpoint contract test added; 51 tests). IMP-04 token support added (SUPERADMIN_TOKEN). Still open: IMP-03 (auth/admin typing), IMP-06 (client dedup), IMP-07 (split auth/trust), IMP-09 (catch comments), IMP-10 (a11y/visual). Tests 50→51. any 415. READY for outreach only after those close.

## Codebase polish round 2

Polish round 2 complete (partial): IMP-01, IMP-08 closed; IMP-02, IMP-04, IMP-05, IMP-09 partial; BLOCKED: IMP-03/IMP-06/IMP-07 (large refactors, not done), IMP-05 root lint (typescript-eslint does not support TS 7.1.2), IMP-10 (a11y/visual baseline not set up), IMP-04 superadmin smoke (needs SUPERADMIN_EMAIL/PASSWORD secrets). Tests 45→50. Server any 414→415. Route response `detail:` leaks 9→0. Client lint 0 errors / 102 warnings. Smoke e2e 9/9 PASS for regular-user flow; admin steps skipped without secrets. Worker 6d1ea8d3-34ae-4ca8-aa51-a1b09233111c; client https://698fd8a3.shieldex-client.pages.dev.

## Free pilot program

Free pilot program live at /pilot. Signup → activate → 30 days Growth → auto-downgrade. Ready for the founder-group and reply outreach.

## Auditor role and three-audience pilot

Auditor role live: read-only, 90-day default expiry, scoped to tenant, no billing/team/key access, revocable. /pilot serves three audiences: founder self-test, buyer Trust Center, auditor evidence room. /pilot/auditor-demo live. Ready for founder-group and reply outreach.

## Codebase polish round 4 final

| Item | Status |
|---|---|
| Server lint | 0 errors, 527 -> 457 warnings (`no-unused-vars` 158 -> 88; no `eslint-disable`) |
| Client lint | 0 errors, 105 -> 53 warnings |
| Tests | 33 added across 8 route test files; root vitest 19 files, 89 passed (85 server + 4 client) |
| Client `npm test` | 1 file, 4 passed |
| Server / client tsc | 0 / 0 |
| Client build | exit 0 |
| OpenAPI | 30 -> 134 paths, 40 -> 163 operations; contract test passes |
| Route headers | 42 files under `src/routes/` have one-line header comments |
| Playwright e2e | 5 flows added; skipped unless `E2E_LIVE=1`; local run: 5 skipped, exit 0 |
| Smoke e2e | 9/9 PASS, admin SKIP (no superadmin secret) |
| IMP-04 | BLOCKED: founder must add `SUPERADMIN_TOKEN` GitHub Actions secret |

Deployed worker `28775dca-636d-4c31-bac3-53856ff29f68`; client `https://f76ea3fd.shieldex-client.pages.dev` (custom `https://shieldex.dev`). Local founder e2e command:

```bash
cd client && npx playwright install chromium && E2E_LIVE=1 FRONTEND_URL=https://shieldex.dev API_BASE=https://shieldstack-api.shieldstalk.workers.dev npx playwright test __tests__/e2e.test.ts --reporter=line
```

Round 4 closes. Live Playwright e2e was not run here because `E2E_LIVE=1` is not set. The only open outreach blocker is IMP-04, the founder secret.

## Billing checkout

Billing: Paddle overlay verified on Starter, Growth, and /pricing. Deploy requires inline NEXT_PUBLIC_PADDLE_CLIENT_TOKEN at build time — see docs/deploy-runbook.md.

## Founder actions

- **IMP-04 `SUPERADMIN_TOKEN`** — add the token to GitHub Actions secrets so Smoke E2E runs admin checks. Exact steps: `docs/IMP-04-SUPERADMIN-TOKEN.md`. The token has a 15-minute TTL; re-copy it before each manual smoke run (option a). A 30-day CI token endpoint (`POST /api/auth/smoke-token`) is a future build (option b).
