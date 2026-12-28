// Trust center deflect statistics route.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireScope } from "../../middleware/auth";
import { ensureV3Tables, computeTrustDelta } from "../../lib/trust-graph-v3";
import { recordTrustCenterViewed } from "../../lib/trust";
import type { RouteEnv } from "../../lib/types";
import { parseFindings, countSeverities, computeTrustScore } from "./_helpers";

const router = new Hono<RouteEnv>();

router.get("/deflects", authMiddleware, requireScope("trust:read"), async (c) => {
  const tenantId = c.get("tenantId");
  const days = Number(c.req.query("days") || 30);
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);

  // Count share link views in the last N days
  const shareLinkRows = await sql`
    SELECT COUNT(*)::int AS count FROM share_link_events sle
    JOIN share_links sl ON sle.share_link_id = sl.id
    WHERE sl.tenant_id = ${tenantId}
      AND sle.event = 'viewed'
      AND sle.created_at > ${cutoff}
  `;
  const shareLinkViews = Number(shareLinkRows[0]?.count || 0);

  // Count trust center views in the last N days
  const trustViewRows = await sql`
    SELECT COUNT(*)::int AS count FROM trust_events
    WHERE tenant_id = ${tenantId}
      AND event_type = 'trust_center_viewed'
      AND created_at > ${cutoff}
  `;
  const trustCenterViews = Number(trustViewRows[0]?.count || 0);

  // Total trust center views of all time
  const totalRows = await sql`
    SELECT COUNT(*)::int AS count FROM trust_events
    WHERE tenant_id = ${tenantId}
      AND event_type = 'trust_center_viewed'
  `;
  const totalViews = Number(totalRows[0]?.count || 0);

  return c.json({
    share_link_views: shareLinkViews,
    trust_center_views: trustCenterViews,
    total: totalViews,
  });
});


// GET /api/trust/public/:slug
// Public, read-only Trust Center view. Only available when the tenant opted in
// (tenants.public_trust = true, default false). Returns counts and timestamps only.

export { router as deflectsRouter };
