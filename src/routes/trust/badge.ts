// Public trust badge SVG route.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireScope } from "../../middleware/auth";
import { ensureV3Tables, computeTrustDelta } from "../../lib/trust-graph-v3";
import { recordTrustCenterViewed } from "../../lib/trust";
import type { RouteEnv } from "../../lib/types";
import { parseFindings, countSeverities, computeTrustScore } from "./_helpers";

const router = new Hono<RouteEnv>();

router.get("/badge/:slug", async (c) => {
  const slug = c.req.param("slug");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);

  const tenantRows = await sql`SELECT id, name, slug, public_trust FROM tenants WHERE slug = ${slug} LIMIT 1`;
  if (tenantRows.length === 0 || tenantRows[0].public_trust !== true) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  const tenant = tenantRows[0];

  const scoreData = await computeTrustScore(sql, tenant.id);
  const findings = scoreData.latestFindings;

  let statusColor = "red";
  let badgeText = "Not Verified";
  if (findings.critical === 0 && scoreData.complianceScore >= 50) {
    statusColor = "green";
    badgeText = "Verified";
  } else if (findings.critical === 0) {
    statusColor = "amber";
    badgeText = "Candidate";
  } else if (findings.critical > 0) {
    statusColor = "red";
    badgeText = "Unverified";
  }

  const timestamp = new Date().toISOString();
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40" viewBox="0 0 200 40">
  <rect width="200" height="40" fill="${statusColor}" rx="6"/>
  <text x="10" y="25" font-family="Arial, Helvetica, sans-serif" font-size="14" fill="white" font-weight="bold">ShieldX ${badgeText}</text>
  <text x="190" y="25" font-family="Arial, Helvetica, sans-serif" font-size="11" fill="white" text-anchor="end">as of ${new Date(timestamp).toLocaleDateString()}</text>
  <text x="10" y="40" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="white">Tenant: ${tenant.name}</text>
</svg>
`;
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "max-age=3600" },
  });
});

// GET /api/trust/public/:slug/status -> JSON (machine-readable)

export { router as badgeRouter };
