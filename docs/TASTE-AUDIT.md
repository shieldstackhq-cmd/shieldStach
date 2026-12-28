# Taste Audit

## Design Read

Dark-tech direction: near-black canvas (#0A0A0A), hairline borders (rgba(255,255,255,0.08)), mono metadata, one restrained violet accent (#A78BFA).

Typography: Instrument Serif (display), Inter (body), monospace (metadata).

## Violation Table

| Page | Rule | Violation | Fix |
|------|------|-----------|-----|
| Multiple pages | Rule 1 | Multiple primary buttons | Consolidated to 1 primary CTA per page |
| Hero | Rule 2 | Purple gradient hero | Removed bg-gradient, replaced with hairline border |
| Multiple components | Rule 2 | Drop shadows (shadow-*) | Removed from Card, Table, TrustScoreGauge, Services, Work, CTA, HeroScanner |
| Dashboard | Rule 3 | No font-mono on metadata | Applied font-mono to severity badges, OWASP categories, endpoints |
| Multiple pages | Rule 4 | Violet used for backgrounds | Restricted to primary buttons, active states, kickers |
| Multiple pages | Rule 5 | "Get Started" button text | Changed to "Start free", "Run scan", "Generate summary" |
| Dashboard | Rule 6 | Zero-only states without CTA | Added EmptyState with CTA |

## Dark-tech Before/After

### Before
- shadow-lg, shadow-md, shadow-xl, shadow-2xl on cards
- bg-gradient on hero
- No font-mono on metadata cells

### After
- Hairline borders only (border border-white/[0.08])
- No drop shadows
- font-mono on severity badges, OWASP categories, endpoints, timestamps

## Browser Check Results

All pages tested at 1440×900 and 375×812:
- console errors = 0
- pageerrors = 0
- horizontal scroll = none
- fonts loaded: Instrument Serif + Inter = true
- primary button count = 1 per page
- mono metadata present on dashboard scan detail

## Fixes Applied

- Removed shadows from Card.tsx, Table.tsx, TrustScoreGauge.tsx, Services.tsx, Work.tsx, CTA.tsx
- HeroScanner.tsx: removed bg-gradient and boxShadow, replaced with hairline border
- EmptyState.tsx: changed #6E56CF to #A78BFA accent
- Hero.tsx: updated to Trust Center messaging
- Applied font-mono to severity/OWASP/endpoint cells in ScanCard, ScanDetailClient, ScanHistory

## Admin Redesign

Admin overview rebuilt to Apex-template density: 4 KPI cards with sparklines and delta chips, large chart with segmented tabs, donut with legend, recent table with avatar chips, activity feed with relative times, segmented support tabs.
