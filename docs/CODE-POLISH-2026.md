# Codebase Polish Report — 2026-12-27

Model: DeepSeek v4 flash (high). Scope: polish only. No product behavior or API contract changes.

## Baseline vs Final

| Metric | Baseline | Final |
|---|---|---|
| Server TS files (src) | 58 (8,787 lines) | 62 (incl. 4 new test files) |
| Client TS/TSX files | 123 (13,039 lines) | 124 (incl. auth-client + test) |
| Server tests | 17 (3 files) | 45 (8 files) |
| Client tests | 0 | 4 (1 file) |
| Server `any` occurrences | 414 | 414 |
| Client `any` occurrences | 68 | 68 |
| `console.log` in server (excl. logger helper) | 2 | 0 |
| `console.log` in client | 0 | 0 |
| `localStorage.getItem("token")` in client | 60 | 43 |
| API base literals in client | 60 | 56 |
| `Authorization: Bearer` literals | 117 | 117 |
| Server catch blocks | 61 | 61 |
| Server tsc | 0 | 0 |
| Client tsc | 0 | 0 |
| Client build | EXIT 0 (~17.9s) | EXIT 0 (~36.0s) |
| Client bundle (`out/`) | — | 3.7 MB |
| Lint | not configured | not configured (see Pass 8) |

## Pass 1 — Baseline

- `git status --short` reports a large working tree (initial commit plus later work). No unexpected deletions in this pass.
- Server `tsc --noEmit` EXIT 0.
- Client `tsc --noEmit` EXIT 0.
- `vitest run`: 3 files, 17 tests passed.
- Client build EXIT 0, ~17.9s.
- Lint: root `package.json` has no `lint` script; client `npm run lint` runs `next lint`, which Next 16 no longer supports. ESLint is not installed in either package.

## Pass 2 — Dead code and duplication

- Removed stray `console.log` from `src/routes/scans.ts` (Trust Graph v3 propagation). The only remaining `console.log` is inside `src/lib/log.ts`, which is the structured logger itself.
- No TODO/FIXME/HACK/XXX markers found in `src/`, `client/`, `scanner/`, `packages/`.
- Created `client/lib/auth-client.ts` with `getToken()`, `apiBase()`, `authFetch(url, init)` (401 refresh + retry).
- Replaced hand-rolled API base + `localStorage.getItem("token")` in the top 5 files by occurrence count:
  - `client/app/dashboard/components/QuestionnaireUpload.tsx`
  - `client/app/dashboard/components/PlanFlexibilityCard.tsx`
  - `client/app/admin/tenants/detail/page.tsx`
  - `client/app/dashboard/components/SettingsCard.tsx`
  - `client/app/dashboard/components/BillingCard.tsx`
- Counts: localStorage token 60 -> 43; API base literals 60 -> 56. Authorization header literals unchanged (117); remaining files still use inline fetch headers.

## Pass 3 — File structure and size

Files over 600 lines (server): `src/routes/auth.ts` (1,144), `src/routes/trust.ts` (873).
- Proposed split:
  - `auth.ts` -> auth-core (signup/login/verify/reset), mfa, sessions.
  - `trust.ts` -> score, graph, public, badge.
- Decision: NOT split in this pass. Both are route modules with shared inline helpers and many handlers that import the same top-level middleware and schemas. Splitting would be a large mechanical refactor with real regression risk against the "do not change product behavior" rule. Roadmap item: `ROADMAP-STRUCT-001` (split auth.ts / trust.ts behind re-exporting parent router).
- No file is 400–600 lines that justified a split.

## Pass 4 — Type safety

- Report-only this pass. Server `any`: 414; client `any`: 68.
- Replacing `any` in the listed security-sensitive files (middleware/auth, billing, admin, trust, scans, trust-graph-v3, ai-provider, admin layout) without changing response shapes is a multi-day refactor and risks changing runtime behavior. Roadmap item: `ROADMAP-TYPES-001` (introduce `AppEnv` Hono generic and `src/lib/types.ts` response types, convert routes file-by-file with tests).
- `src/middleware/auth.ts` already types the Hono `Context` in helpers; `requireScope`/`requireSuperadmin` error bodies now include `code` (additive only).

## Pass 5 — Error handling

- Extracted error handler behavior verified by test. Fixed global error responses in `src/index.ts`:
  - authenticated Zod error now includes `code: 400`;
  - global 500 body is `{ error: "internal_error", code: 500 }` (no stack, no SQL, no message leak);
  - malformed JSON body is `{ error: "invalid_json", code: 400 }`;
  - not-found is `{ error: "not_found", code: 404 }`;
  - 503/429 responses now include `code`.
- Catch blocks in `src/lib/*` are best-effort helpers (trust events, alerts, trust graph) that intentionally fail open; left unchanged to avoid changing behavior. Server catch count unchanged (61).
- Note: `scanner/ssrf_guard.py` had a syntax error (escaped quotes made the module unparseable). Rewrote it cleanly; `python3 -c "ast.parse(...)"` now passes.

## Pass 6 — Consistent API responses

- Global error shapes in `src/index.ts` standardized (see Pass 5).
- `requireScope` now returns `{ error: "scope_insufficient", code: 403 }`; `requireSuperadmin` returns `{ error: "superadmin_required", code: 403 }`.
- Remaining route handlers return error objects without `code` in many places. Changing all of them touches ~30 route files and risks contract changes; tracked as `ROADMAP-ERRORS-001`.
- Error message strings that clients may read were not renamed (e.g. "Missing token or API key"), to honor "do not change API contracts".

## Pass 7 — Test coverage

Added:
- `src/__tests__/auth-scope.test.ts` (3 tests) — requireScope allow/deny.
- `src/__tests__/ssrf-guard.test.ts` (16 tests) — blocked hosts/schemes/IPs, IPv4-mapped IPv6.
- `src/__tests__/error-handler.test.ts` (2 tests) — 500 `internal_error` with no leak; 404 `not_found`.
- `src/__tests__/admin-delete-guard.test.ts` (3 tests) — wrong confirm, own tenant, last superadmin (mocked DB).
- `client/__tests__/auth-client.test.ts` (4 tests) — getToken, apiBase, authFetch 401 refresh+retry.
- Extended `vitest.config.ts` to include `client/__tests__`.
- Existing `tenant-isolation.test.ts` (8 placeholder tests) kept.

`vitest run`: 8 files, 45 tests passed.

## Pass 8 — Lint and config

- Root and client have `"strict": true` in tsconfig.
- Wrangler root `compatibility_date = "2026-01-01"`, `compatibility_flags = ["nodejs_compat", "nodejs_compat_populate_process_env"]`; scanner `compatibility_date = "2026-01-01"` with Python flags. Dates match.
- Lint tooling is absent: no ESLint dependency, no config, root has no `lint` script, and Next 16 dropped `next lint`. Adding ESLint + Flat config would surface a large error set and is outside a behavior-safe polish pass. Reported as blocked; roadmap item: `ROADMAP-LINT-001`.

## Files changed

- `src/routes/scans.ts` (removed console.log)
- `src/index.ts` (error bodies + code keys)
- `src/middleware/auth.ts` (added `code` to 403 errors)
- `scanner/ssrf_guard.py` (syntax fix)
- `client/lib/auth-client.ts` (new)
- 5 client files (use auth-client helper)
- `vitest.config.ts` (include client tests)
- 5 new test files

## Remaining tech debt

- `ROADMAP-TYPES-001`: reduce `any` (414 server / 68 client).
- `ROADMAP-ERRORS-001`: add `code` to every route error body.
- `ROADMAP-STRUCT-001`: split `auth.ts` and `trust.ts` behind re-exporting routers.
- `ROADMAP-LINT-001`: add ESLint (flat config) to both packages and a working lint script.
- `ROADMAP-DUP-001`: finish token/API-base dedup in remaining ~36 client files; route through `authFetch`.
