# Admin Entry Point: superadmin visibility

When the logged-in user has `is_superadmin: true`, the following admin UI elements are shown. When false, they are hidden.

## Dashboard Sidebar
- A new **"PLATFORM"** group appears at the bottom of the sidebar
- Contains three items:
  - **Admin Overview** → `/admin` (icon: Shield/LayoutDashboard)
  - **Tenants** → `/admin/tenants` (icon: Building2)
  - **Support Queue** → `/admin/support` (icon: Inbox)
- Only visible when `isSuperadmin` is true (read from localStorage on login or fetched from `/api/tenants/me`)

## Dashboard Topbar
- A **"SUPERADMIN"** pill appears next to the tenant name
- Background: `bg-[#A78BFA]/15`, text: `#[A78BFA]`, border: `#[A78BFA]/30`
- Text: `SUPERADMIN` in uppercase `10px` tracking-widest
- An **"Admin panel →"** link appears that routes to `/admin`
- Only visible when superadmin

## Non-superadmin users
- No **"PLATFORM"** group in the sidebar
- No SUPERADMIN pill in the top bar
- Navigating directly to `/admin` or any `/admin/...` route redirects to `/login` or shows 403

## Backend changes
- `GET /api/tenants/me` now returns `is_superadmin` field in the JSON response
- `POST /api/auth/login` and `POST /api/auth/signup` now include `is_superadmin` in the user object
- JWT auth middleware (`authMiddleware`) sets `c.set("is_superadmin", payload.is_superadmin || false)` from the JWT payload
- `requireSuperadmin` middleware checks `user.is_superadmin === true` in the database
- Admin routes require `authMiddleware` (sets userId from JWT) before `requireSuperadmin` (checks DB).
- Admin queries use the correct table names: `security_scans` (not `scans`), `webhook_deliveries.response_code` (not `status_code`), `webhook_deliveries.attempted_at` (not `created_at`), `alert_deliveries.attempted_at` (not `created_at`).
- Root cause of data-loading failure: `requireSuperadmin` was applied without `authMiddleware`, so `userId` was always undefined → 403. Plus wrong table/column names caused 500s after auth was fixed.

## Files modified
- `src/routes/tenants.ts` — added `is_superadmin` to `/api/tenants/me` response
- `src/routes/auth.ts` — added `is_superadmin` to login/signup user responses and JWT payload
- `src/middleware/auth.ts` — added `is_superadmin` to signJWT and authMiddleware
- `client/lib/useSuperadmin.ts` — new hook that reads `is_superadmin` from localStorage or fetches `/api/tenants/me`
- `client/components/dashboard/Sidebar.tsx` — added PLATFORM group conditionally for superadmins
- `client/components/dashboard/Topbar.tsx` — added SUPERADMIN pill and Admin panel link
- `client/app/login/page.tsx` — caches is_superadmin in localStorage on login
- `client/app/signup/page.tsx` — caches is_superadmin in localStorage on signup
- `client/app/admin/layout.tsx` — admin layout that gated on token from localStorage
- `client/app/admin/page.tsx` — admin overview page with KPIs and tenant table
- `client/app/admin/tenants/page.tsx` — admin tenants listing page
- `client/app/admin/audit/page.tsx` — admin audit log page
- `client/app/admin/support/page.tsx` — admin support queue page
- `client/app/admin/users/page.tsx` — admin users page
- `client/app/admin/health/page.tsx` — admin health page
- `client/app/admin/layout.tsx` — admin layout file
- `client/app/admin/page.tsx` — admin overview page
- `docs/ADMIN.md` — this documentation

## Verification
- Login as superadmin (`yatichbrian99@gmail.com`): sidebar shows PLATFORM group, top bar shows SUPERADMIN pill, `/admin` routes load
- Login as non-superadmin: no admin links visible, `/admin` redirects to `/login`
- `GET /api/tenants/me` with superadmin token returns `is_superadmin: true`
## Admin Redesign (Apex-style layout)

The admin pages were rebuilt to match the Apex Dashboard template density while keeping the ShieldX dark-tech palette (#0A0A0A canvas, #0D0D12 surface, hairline borders, #A78BFA accent, mono metadata).

### Routes
- `/admin` — overview with 4 KPI cards, scans overview card with segmented tabs, revenue-by-plan donut, pending approvals progress, recent tenants table with avatar chips, support queue feed.
- `/admin/tenants` — restyled table with 24px avatar initials, plan pill, status dot, hover actions, plan filter pills, search with ⌘K hint, pagination.
- `/admin/support` — segmented tabs (Failed Webhooks | Failed Alerts | Paused Tenants | Pending Approvals) with card lists and approve/reject actions.
- `/admin/audit` — audit log table.
- `/admin/health` — 4 cards (DB, Scanner, 5xx count, uptime) with green/red dots.

### Components
- `client/app/admin/components/AdminKpiCard.tsx` — label, value, delta chip, icon chip, sparkline (SVG polyline 80×28px).
- `client/app/admin/components/AdminDonutCard.tsx` — SVG donut with center label + legend.
- `client/app/admin/components/AdminProgressRow.tsx` — label + value/target + progress bar + percentage.
- `client/app/admin/components/AdminRecentTable.tsx` — generic recent-items table wrapper.
- `client/app/admin/components/AdminActivityFeed.tsx` — icon chip + title + subtitle + relative time.
- `client/app/admin/components/AdminSearchInput.tsx` — rounded search input with ⌘K hint, debounce 250ms, updates URL ?q=.

### Data source for sparklines
- `GET /api/admin/trends` returns `tenants_last_7d`, `scans_last_7d`, `mrr_last_7d`.
- Derived from `tenants.created_at` and `security_scans.created_at` grouped by day.
- MRR trend is a flat line (MRR is current plan state, not a time series). Shown honestly as "no trend data yet" where unavailable.
- KPI cards show flat sparklines with "no trend data yet" note when trend data is empty.

### Verification
- All admin routes return 200.
- Superadmin gate intact (non-superadmin gets 403 / redirect).
- 0 console errors on /admin, /admin/tenants, /admin/support for superadmin.
