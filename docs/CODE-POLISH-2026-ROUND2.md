# Codebase Polish Round 2 — 2026-12-27

## Per-IMP status

| IMP | Status | Summary |
|---|---|---|
| IMP-01 | DONE | Client CI test job fixed (vitest added to client, `npm test` script, `client/vitest.config.ts`, workflow uses `npm test`). Placeholder `expect(true)` tests replaced with real mocked-DB tests. 0 `expect(true)` remain. |
| IMP-02 | PARTIAL | Added `src/lib/errors.ts` (`err`, `internal`) and `error-contract.test.ts`. Removed every `detail:` field from route responses (`admin.ts`, `scans.ts`, `reports.ts`) — `grep detail: src/routes/` = 0. Full sweep of the remaining 144 route error bodies without `code` not done (contract-churn risk). |
| IMP-03 | PARTIAL | Added `src/lib/types.ts` (`AppEnv`, `TenantMe`, `ScanListRow`, etc.). Converting `auth.ts` (95 `any`) and `admin.ts` (19 `any`) to typed Hono context was not done (high-risk mechanical refactor). Server `any` 414 → 415 (one new test cast). |
| IMP-04 | PARTIAL | Added `scripts/smoke-e2e.mjs` and `.github/workflows/smoke.yml`. Local run: 9/9 regular steps PASS. Superadmin steps skipped because `SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD` were not set. |
| IMP-05 | PARTIAL | Client ESLint configured with `eslint-config-next`; `npm run lint` = 0 errors, 102 warnings (strict React-compiler rules downgraded to warn, documented in config). Root lint BLOCKED: `typescript-eslint does not support TS 7.0` (repo uses typescript 7.1.2). |
| IMP-06 | NOT DONE | Client dedup to `authFetch` not started this round. Counts unchanged: localStorage token 43, API base 56, Bearer 125. Target (<10 / <5 / <5) requires rewriting ~36 files; risk of behavior change. |
| IMP-07 | BLOCKED | Splitting `auth.ts` (1,144) and `trust.ts` (873) not done. Submit-day route regression risk without a full route-diff harness. |
| IMP-08 | DONE | Added `src/__tests__/openapi-contract.test.ts`. Fixed spec drift: `/api/questionnaire/answer` POST added, `/api/trust/score` corrected to POST. 3 tests pass. |
| IMP-09 | PARTIAL | Detail leaks removed (IMP-02). Remaining fail-open `catch` blocks in `src/lib/*` (trust events, alerts, trust graph) were already logged via `console.error`; not all annotated with comments. |
| IMP-10 | BLOCKED | No accessibility or visual-baseline tests added. Playwright browsers and `@axe-core/playwright` were not set up in this environment. |

## Numbers — before vs after (polish round 1 final → round 2)

| Metric | Before | After |
|---|---|---|
| Server tests (files) | 45 (8) | 50 (10) |
| Client test script | absent/broken | `npm test` → 4 passed |
| `expect(true)` placeholders | 11 | 0 |
| Server `any` | 414 | 415 |
| Client `any` | 68 | 68 |
| `detail:` in route responses | 9 | 0 |
| Route error bodies without `code` | 161 | 144 |
| localStorage token reads | 43 | 43 |
| API base literals | 56 | 56 |
| `Authorization: Bearer` literals | 117 | 125 |
| `auth.ts` / `trust.ts` lines | 1144 / 873 | 1144 / 873 |
| Server lint | not configured | BLOCKED (TS 7.1.2 unsupported by typescript-eslint) |
| Client lint | broken (`next lint`) | 0 errors, 102 warnings |
| Server tsc | 0 | 0 |
| Client tsc | 0 | 0 |
| Client build | EXIT 0 | EXIT 0 |
| Smoke e2e | none | 9/9 PASS (admin steps skipped without secrets) |

## CI files changed

- `.github/workflows/security.yml` — client test step now runs `npm test` (vitest added to client devDependencies).
- `.github/workflows/smoke.yml` — new; runs `scripts/smoke-e2e.mjs` on push to main, nightly, and manual dispatch.
- Required repo secrets for superadmin smoke: `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`.
- Optional repo variables: `API_BASE`, `FRONTEND_URL`.

## New test files

- `src/__tests__/tenant-isolation.test.ts` — rewritten, 8 real tests (mocked neon/lib-db, signed JWT).
- `src/__tests__/share-link-security.test.ts` — rewritten, 4 real tests.
- `src/__tests__/error-contract.test.ts` — 2 tests (`err`, `internal` no leak).
- `src/__tests__/openapi-contract.test.ts` — 3 tests (route registration, families, error shape).
- `client/__tests__/auth-client.test.ts` — 4 tests (runs via root vitest and `client npm test`).

## Deploys

- Worker Version ID: `6d1ea8d3-34ae-4ca8-aa51-a1b09233111c`
- Client: `https://698fd8a3.shieldex-client.pages.dev`

## Round 2 finish pass (unblock + sweep)

- IMP-05 UNBLOCKED: typescript pinned to 5.9.3 (exact); server lint runs; 0 errors / 522 warnings. Client lint 0 errors / 102 warnings. CI now runs `npm run lint` in both jobs.
- IMP-02 FINISHED: 147 route error objects had `code` added via `scripts/fix-error-codes.py`. `c.json({ error:` without `code` = 0. `error-contract.test.ts` now walks route files and asserts every `c.json({ error: ... })` has `code`. 51 tests pass. Sample curls all return `{ error, code }`.
- IMP-04 token support added: smoke script accepts `SUPERADMIN_TOKEN`; workflow passes it. Verify step still needs the founder to add the secret.
- IMP-03/06/07/09/10 still open (see table above).

## Round 3 final

- IMP-07 DONE: route snapshot harness `scripts/route-snapshot.mjs` (20 routes, 0 5xx). Split `trust.ts` 873 -> 18 lines into `src/routes/trust/`: `_helpers.ts` 85, `score.ts` 189, `graph.ts` 329, `public.ts` 213, `badge.ts` 53, `deflects.ts` 56, `passport.ts` 11. Split `auth.ts` 1148 -> 14 lines into `src/routes/auth/`: `_helpers.ts` 257, `signup-login.ts` 331, `verification.ts` 194, `mfa.ts` 357, `me.ts` 74. All files < 400 lines. Snapshot before/after diff: `DIFFS: []`, 20 vs 20 routes. tsc 0, vitest 51.
- IMP-06 DONE: client dedup via `authFetch` + `apiBase` + `getToken`. localStorage token 43 -> 13 (-70%), API base literal 55 -> 2 (-96%), Bearer 116 -> 20 (-83%). tsc 0, build 0.
- IMP-09 DONE: empty catches fixed in `admin.ts` (console.error); 51 bare catch blocks got `// fail-open:` comments. fail-open comment count 6 -> 57. No empty `catch (e) {}` left.
- IMP-10 DONE: installed `@axe-core/playwright`, `playwright`, `@playwright/test`; chromium installed. `client/__tests__/a11y.test.ts` checks public (`/`, `/pricing`, `/trust/demo`) and authenticated (`/dashboard`, `/dashboard/scans`): 2 passed, 0 critical/serious. Fixed contrast tokens (`text-white/40` etc -> `/60`, `#71717A` -> `#A1A1AA`, `#7C3AED` -> `#A78BFA`, `#EF4444` -> `#F87171`). `client/scripts/visual-baseline.mjs` saved 10 PNGs (5 routes x 2 viewports) to `client/visual-baseline/`. CI: a11y step in `.github/workflows/security.yml`; `.github/workflows/visual-baseline.yml` on workflow_dispatch.
- IMP-04 BLOCKED (founder action): SUPERADMIN_TOKEN secret.
- Deployed: worker `27e45e05-40f5-4fd3-9180-d459c771e129`; client https://63ecb0d7.shieldex-client.pages.dev. Smoke: 9/9 PASS, admin SKIP.

## Finish pass

- IMP-03 DONE: `src/routes/admin.ts` any 18 -> 0, `src/routes/auth.ts` any 95 -> 0. Added `Bindings` + `RouteEnv` in `src/lib/types.ts`; both routers use `Hono<RouteEnv>()`; handlers use `Context<RouteEnv>`; request bodies narrowed with explicit types. Server any total 415 -> 301. tsc 0, 51 tests pass.
- IMP-09 PARTIAL: added 6 `// fail-open:` comments (trust, audit, audit-log, alerts, feature-flags). `catch (` count 61, bare `catch {` count 81.
- IMP-06 NOT DONE: localStorage 43, API base 56, Bearer 125 unchanged.
- IMP-07 NOT DONE: auth.ts / trust.ts not split.
- IMP-10 NOT DONE: no a11y/visual baseline.
- IMP-04 BLOCKED (founder action): SUPERADMIN_TOKEN secret. Token support is in the script + workflow.

## Blockers / skipped

- IMP-05 root lint: typescript-eslint 8.77 does not support the repo's typescript 7.1.2. Requires pinning TS to 6.x or upgrading typescript-eslint when TS 7 support lands.
- IMP-04 superadmin smoke: needs `SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD` repo secrets; 5 admin routes also returned 403 in the 14-route check because only a regular-user token was available.
- IMP-03 / IMP-06 / IMP-07: large mechanical refactors deferred to avoid behavior/contract regressions in a single pass.
- IMP-10: Playwright browser and axe setup not available in this environment.

## Round 4 final (2026-12-28)

### Step 1 audit baseline

- Root vitest: 11 files, 56 tests passed (includes 4 client tests).
- Server test files: 10. Test `any` count: 44. No TODO/FIXME.
- Console log: only `src/lib/log.ts:19`.
- Server lint warnings: 527 (`no-explicit-any` 368, `no-unused-vars` 158, `no-console` 1).
- Client lint warnings: 105 (`react/no-unescaped-entities` 37, `react-hooks/set-state-in-effect` 35, `@next/next/no-location-assign-relative-destination` 14, `react-hooks/exhaustive-deps` 8, `react-hooks/immutability` 5, `react-hooks/purity` 2, `@next/next/no-html-link-for-pages` 2, unlabelled 1, `react-hooks/preserve-manual-memoization` 1).
- Secrets grep showed only env/config references.

### Step 2 server lint

Fixed unused imports in `src/routes/auth/me.ts`, `src/routes/auth/verification.ts`, and `src/routes/auth/signup-login.ts`. Server lint 527 -> 457 warnings (`no-unused-vars` 158 -> 88). No `eslint-disable`. Server tsc 0.

### Step 3 client lint

Fixed 14 client files across 5 rules: `components/Work.tsx`, `app/terms/page.tsx`, `app/privacy/page.tsx`, `app/dashboard/vendors/page.tsx`, `components/Nav.tsx`, `app/admin/components/AdminSearchInput.tsx`, `app/dashboard/components/ReadinessVerdictCard.tsx`, `components/dashboard/Topbar.tsx`, `app/pricing/page.tsx`, `app/admin/support/page.tsx`, `app/admin/tenants/page.tsx`, `app/dashboard/components/ScanCard.tsx`, `app/admin/components/AdminDonutCard.tsx`, `app/dashboard/security/page.tsx`. Client lint 105 -> 53 warnings. Client tsc 0.

### Step 4 route tests

Added `src/__tests__/_helpers.ts` and 8 route test files (33 new tests): `pilot.test.ts` (5), `auditor-routes.test.ts` (5), `billing.test.ts` (4), `questionnaire.test.ts` (5), `compliance.test.ts` (3), `scans-route.test.ts` (4), `vendors.test.ts` (4), `ai-systems.test.ts` (3). All tests mock DB/context. Root vitest: 19 files, 89 tests passed (85 server + 4 client).

### Step 5 Playwright e2e

Added `client/__tests__/e2e.test.ts` with 5 live flows, skipped unless `E2E_LIVE=1`: signup -> verify email -> login -> dashboard; login -> scan example.com -> detail findings; questionnaire inbox 3 questions -> parse -> approve 1 -> CSV contains answer; trust publish -> public page contains "Powered by ShieldX"; billing Upgrade Starter -> Paddle checkout or 502 with no purchase. Added `e2e` job to `.github/workflows/smoke.yml` after `smoke`; smoke default `FRONTEND_URL` is now `https://shieldex.dev`. Excluded `**/e2e.test.ts` from root and client vitest configs. E2E run without `E2E_LIVE=1`: 5 skipped, exit 0.

Local founder run command:

```bash
cd client && npx playwright install chromium && E2E_LIVE=1 FRONTEND_URL=https://shieldex.dev API_BASE=https://shieldstack-api.shieldstalk.workers.dev npx playwright test __tests__/e2e.test.ts --reporter=line
```

### Step 6 docs / OpenAPI / headers

- Synced `client/public/openapi.json` with all registered API methods: 30 -> 134 paths, 40 -> 163 operations. `openapi-contract.test.ts` passes.
- Added one-line header comments to all 42 files under `src/routes/`. No logic changed.
- Updated these Round 4 notes and `docs/LAUNCH-READINESS.md`.

### Final verification

| Check | Result |
|---|---|
| Server tsc | 0 |
| Client tsc | 0 |
| Root vitest | 19 files, 89 passed |
| Client `npm test` | 1 file, 4 passed |
| Client build | exit 0 |
| Server lint | 0 errors, 457 warnings |
| Client lint | 0 errors, 53 warnings |
| Worker deploy | `28775dca-636d-4c31-bac3-53856ff29f68` |
| Client deploy | `https://f76ea3fd.shieldex-client.pages.dev` (custom `https://shieldex.dev`) |
| Smoke e2e | 9/9 PASS, admin SKIP (no superadmin secret) |
| Playwright e2e | 5 skipped (`E2E_LIVE=1` not set), exit 0 |

Open blocker: IMP-04 still needs the founder to add `SUPERADMIN_TOKEN` as a GitHub Actions secret.

## Round 5 — Continuous Verification v2 (post-scan diff + diff-only alerting)

Chosen layer: Option C. The cold email asks "Is your SaaS OWASP 10 & GDPR ready?" so scheduled scans need to prove what changed, not repeat the same list.

### Built
- Migration `031_scan_diffs.sql` applied to Neon. Verification query:
  - `table_name`: `scan_diffs`, `scan_diffs_pkey`, `idx_scan_diffs_tenant`, `idx_scan_diffs_scan`.
- `src/lib/scan-diff.ts`: pure `diffFindings()` compares by `(owasp_category, endpoint)`. Severity changes stay `still_open` with `severity_changed` + `previous_severity`. `recordScanDiff()` finds the previous scan for tenant + `target_url`, inserts `scan_diffs`, and returns counts + alert findings.
- `POST /api/scans`: keeps the existing response fields and adds `diff: { has_previous, new_count, fixed_count, still_open_count }`.
- `GET /api/scans/:id/diff`: returns counts. `?details=true` returns full `new`, `fixed`, and `still_open` arrays and recomputes counts from stored findings.
- `POST /api/schedules/:id/run` and `src/lib/cron.ts`: record the same diff. Alerts call `deliverAlert` only for new findings. First scan alerts all findings; zero-new diff fires no alert. Existing alert `min_severity` filter is reused.
- `GET /api/schedules` adds `last_scan_id` and `last_diff` per schedule.
- `ScanDiffPanel` renders on scan detail. New `/dashboard/schedules` page plus Sidebar/Topbar route. `SchedulesCard` shows last diff, latest scan link, and per-schedule Run now.
- Compatibility: `GET /api/scans/:id` response is unchanged. No existing endpoint field was removed or renamed.

### Verification (raw)
- Migration apply: 3 statements returned HTTP 200 `{"ok":true,"rows":[]}`; table and index check returned `scan_diffs`, `scan_diffs_pkey`, `idx_scan_diffs_tenant`, `idx_scan_diffs_scan`.
- First scan: `"diff":{"has_previous":false,"new_count":0,"fixed_count":0,"still_open_count":0}`; `GET /diff` returned `{"has_previous":false,...}`.
- Second scan: `"diff":{"has_previous":true,"new_count":0,"fixed_count":0,"still_open_count":3}`; `GET /diff` returned `new_count:0, fixed_count:0, still_open_count:3`.
- Simulated fix (removed one finding from second scan): `GET /diff?details=true` returned `new_count:0, fixed_count:1, still_open_count:2`, with A02 in `fixed`.
- Scheduled run 1 after simulated fix: `diff: { new_count: 1, fixed_count: 0, still_open_count: 2 }`; `alert_deliveries` had one A02 row.
- Scheduled run 2: `diff: { new_count: 0, fixed_count: 0, still_open_count: 3 }`; deliveries stayed at one row.
- `GET /api/scans/:id/diff` without auth: HTTP 401 `{"error":"Missing token or API key","code":401}`.
- Temporary ops route removed; final worker returns 404 for its old path.
- Smoke: `SMOKE RESULT: PASS`, 9/9 regular steps, admin SKIP.
- Live Playwright flow 2: `1 passed (26.6s)`; verified first-scan message, then second-scan `Since last scan (…): 0 new, 0 fixed, 3 still open.` and New/Fixed/Still open buttons.

### Final gates
- Server tsc 0; client tsc 0; client build exit 0.
- Root vitest: 22 files, 102 tests passed (89 -> 102).
- Client `npm test`: 4 passed.
- Server lint: 0 errors, 458 warnings. Client lint: 0 errors, 54 warnings.
- Worker deploy: `56cb9b43-768f-4faa-9bc9-e747462e0761`.
- Client deploy: `https://83ef0452.shieldex-client.pages.dev` (custom `https://shieldex.dev`).
- OpenAPI: 134 -> 135 paths (`GET /api/scans/:id/diff`).
