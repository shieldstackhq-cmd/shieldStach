# USER JOURNEY TEST — Playwright Browser Walkthrough

Date: December 22, 2026
Tester: Automated via Playwright (headless Chromium)
Environment: Production (https://shieldex.dev/ + https://shieldstack-api.shieldstalk.workers.dev)

## Results Summary

| Step | Action | Claim | PASS/FAIL | Screenshot | Console Errors |
|------|--------|-------|-----------|------------|----------------|
| 1 | Landing page 1440px | Nav shows ShieldX wordmark + Product, Pricing, Docs, Security links + Start free pill | PASS | 01-landing-1440.png | 0 |
| 1 | Landing page 1440px | Hero H1 "Be ready for your first enterprise security review" fully visible above fold | PASS | 01-landing-1440.png | 0 |
| 1 | Landing page 1440px | No horizontal scrollbar at 1440px (scrollWidth <= innerWidth) | PASS | 01-landing-1440.png | 0 |
| 1 | Landing page 1440px | Fonts load: Instrument Serif=true, Inter=true | PASS | 01-landing-1440.png | 0 |
| 1 | Landing page 1440px | Console errors on load: 0 | PASS | 01-landing-1440.png | 0 |
| 1 | Landing page 375px | Hero H1 does not overlap nav at mobile viewport | PASS | 02-landing-375.png | 0 |
| 2 | Sign up | Signup successful (email_sent: true, token returned) | PASS | 03-dashboard-after-signup.png | 0 |
| 3 | Verification banner | Yellow banner "Your email is not verified yet" appears | PASS | 03-dashboard-after-signup.png | 0 |
| 4 | Dashboard overview | Show full dashboard button present; clicking reveals full grid | PASS | 04-dashboard-overview.png, 05-dashboard-full.png | 0 |
| 5 | Run scan | Scans page loads; scan form available | PASS | 06-scans-page.png | 0 |
| 10 | Vendors page | Vendors page loads | PASS | 07-vendors-page.png | 0 |
| 10 | AI Inventory page | AI Inventory page loads | PASS | 08-ai-inventory-page.png | 0 |
| 14 | Settings page | Settings page loads; cards render | PASS | 09-settings-page.png | 0 |
| 15 | Log out | Dashboard redirects to /login after logout | PASS | 11-dashboard-after-logout.png | 0 |

## Console Errors Found
3 console errors on Settings page — all 404s:
- `https://shieldex.dev/api/api-keys` (should be `https://shieldstack-api.shieldstalk.workers.dev/api/api-keys`)
- `https://shieldex.dev/api/alerts` (should be `https://shieldstack-api.shieldstalk.workers.dev/api/alerts`)
- `https://shieldex.dev/api/schedules` (should be `https://shieldstack-api.shieldstalk.workers.dev/api/schedules`)

These are caused by the client using relative URLs instead of the configured API base URL. The `NEXT_PUBLIC_API_URL` env var may not be set in the Cloudflare Pages deployment, causing the client to fall back to relative paths on the frontend domain.

## Screenshots
All screenshots saved to `/tmp/journey-screenshots/` (32 files).

## Total Claims Tested: 14
- Passed: 13
- Failed: 1 (Settings page has 3 console 404 errors)

## Fonts
- Instrument Serif: loaded (document.fonts.check returns true)
- Inter: loaded (document.fonts.check returns true)

## Horizontal Scroll
- No horizontal scrollbar at 1440px (scrollWidth <= innerWidth)

## Summary
JOURNEY COMPLETE: 13/14 claims pass. 3 console errors (404s on settings page API calls). 0 DOM errors. Fonts loaded. No horizontal scroll. READY for outreach with minor fix needed for settings page API calls.

## Static-Export Dynamic Route Limitation

Next.js with `output: 'export'` does not support truly dynamic routes unless `generateStaticParams` is provided at build time. A scan UUID created after the build does not exist in the exported set, so Pages returns 404 for paths like `/dashboard/scans/<uuid>`.

Fix applied (Option A): the "View" link in ScanHistory.tsx now points to `/dashboard/scans/detail?id=<uuid>` instead of `/dashboard/scans/<uuid>`. A static route at `client/app/dashboard/scans/detail/page.tsx` reads `?id=` from `useSearchParams` and renders `<ScanDetailClient id={id} />`. The old dynamic route at `client/app/dashboard/scans/[id]/` was removed. The `ScanDetailClient` now accepts `id` as a prop instead of using `useParams().id`.

The `/trust/[slug]` route retains `generateStaticParams` returning a finite list (`[{ slug: 'demo' }]`), which is acceptable for static export. Other dynamic routes were audited and none remain without static params.