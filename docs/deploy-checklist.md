# ShieldStack Deploy Checklist

1. Create Neon project, copy pooled connection string (hostname contains -pooler).
2. wrangler secret put DATABASE_URL (paste pooled string).
3. wrangler secret put JWT_SECRET (random 32+ chars).
4. Run migrations via neon SQL editor or psql with direct connection (not D1).
5. npm run deploy (wrangler deploy).
6. curl smoke test: POST /api/auth/signup → POST /api/auth/login → POST /api/scans → GET /api/scans/:id.
7. Tenant isolation test: create tenant A scan, login as tenant B, GET same scan id → expect 404.
8. Update frontend NEXT_PUBLIC_API_URL to Workers URL.
9. Verify CORS: curl -H "Origin: https://shieldstack-client.pages.dev" -I <workers-url>/api/auth/login → expect Access-Control-Allow-Origin header.
10. Run CLI against a test repo with --pr, verify PR comment appears.