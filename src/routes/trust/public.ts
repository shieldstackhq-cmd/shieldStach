// Public trust center, status, directory, and verification routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireScope } from "../../middleware/auth";
import { ensureV3Tables, computeTrustDelta } from "../../lib/trust-graph-v3";
import { recordTrustCenterViewed } from "../../lib/trust";
import type { RouteEnv } from "../../lib/types";
import { parseFindings, countSeverities, computeTrustScore } from "./_helpers";

const router = new Hono<RouteEnv>();

router.get("/public/directory", async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const limit = Math.min(50, Math.max(1, Number(c.req.query("limit") || 50)));
  const offset = Math.max(0, Number(c.req.query("offset") || 0));
  const q = (c.req.query("q") || "").trim().toLowerCase();

  const rows = await sql`
    SELECT id, name, slug, public_trust FROM tenants
    WHERE public_trust = true
    ORDER BY name ASC
    LIMIT ${limit} OFFSET ${offset}
  `;

  // Filter by search query if provided
  const filteredRows = q
    ? rows.filter((t: Record<string, unknown>) =>
        String(t.name || "").toLowerCase().includes(q) ||
        String(t.slug || "").toLowerCase().includes(q)
      )
    : rows;

  // Get all opted-in tenants for vendor overlap detection
  const allOptedIn = await sql`
    SELECT id, name, slug FROM tenants WHERE public_trust = true
  `;
  const domainToSlug = new Map<string, string>();
  for (const t of allOptedIn) {
    // Match vendor domains against tenant slugs (vendors with a domain matching a tenant slug)
    domainToSlug.set(String(t.slug).toLowerCase(), String(t.slug));
  }

  const list = [];
  for (const t of filteredRows) {
    const scoreData = await computeTrustScore(sql, t.id);

    // Find vendor overlaps: check if any of this tenant's vendors have a domain matching another opted-in tenant
    const vendorRows = await sql`SELECT name, domain FROM vendors WHERE tenant_id = ${t.id}`;
    const vendorLinks = [];
    for (const v of vendorRows) {
      if (v.domain) {
        const matchedSlug = domainToSlug.get(String(v.domain).toLowerCase());
        if (matchedSlug && matchedSlug !== t.slug) {
          const matchedTenant = allOptedIn.find((x: Record<string, unknown>) => x.slug === matchedSlug);
          vendorLinks.push({
            name: matchedTenant?.name || v.name,
            slug: matchedSlug,
          });
        }
      }
    }

    list.push({
      name: t.name,
      slug: t.slug,
      score: scoreData.overall,
      compliance_pct: scoreData.complianceScore,
      link: `/trust/${t.slug}`,
      vendor_links: vendorLinks,
      last_verified: new Date().toISOString(),
    });
  }
  // sort by score desc
  list.sort((a, b) => b.score - a.score);

  const countRows = await sql`SELECT COUNT(*)::int AS c FROM tenants WHERE public_trust = true`;
  const total = Number(countRows[0]?.c || 0);

  return c.json({ items: list, total, limit, offset });
});


// GET /api/trust/deflects
// Returns deflect counter for a tenant: share_link_views + trust_center_views in last N days

router.get("/public/:slug", async (c) => {
  const slug = c.req.param("slug");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);

  const tenantRows = await sql`
    SELECT id, name, slug, public_trust, trust_center_config FROM tenants WHERE slug = ${slug} LIMIT 1
  `;
  if (tenantRows.length === 0 || tenantRows[0].public_trust !== true) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  const tenant = tenantRows[0];

  const scoreData = await computeTrustScore(sql, tenant.id);

  const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenant.id}`;
  const latestRows = await sql`
    SELECT status, findings, created_at
    FROM security_scans
    WHERE tenant_id = ${tenant.id}
    ORDER BY created_at DESC
    LIMIT 1
  `;
  const answersRows = await sql`SELECT COUNT(*)::int AS count FROM questionnaire_answers WHERE tenant_id = ${tenant.id}`;

  // Compliance per framework
  const frameworks = ["soc2", "gdpr", "hipaa"];
  const compliance: Record<string, unknown> = {};
  for (const fw of frameworks) {
    const rows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenant.id} AND framework = ${fw}`;
    const total = Number(rows[0]?.total || 0);
    const done = Number(rows[0]?.done || 0);
    compliance[fw] = { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }

  // Record trust center view event (rate-limited: once per IP per 24h)
  const clientIp = c.req.header("CF-Connecting-IP") || c.req.header("x-forwarded-for") || null;
  await recordTrustCenterViewed(sql, tenant.id, clientIp);

  const latest = latestRows[0];
  const sev = latest ? countSeverities(parseFindings(latest.findings)) : { critical: 0, high: 0, medium: 0, low: 0 };
  const totalFindings = sev.critical + sev.high + sev.medium + sev.low;

  return c.json({
    tenant: { name: tenant.name, slug: tenant.slug },
    trust_center_config: tenant.trust_center_config || {},
    trust_score: scoreData.overall,
    scan: {
      status: latest?.status || null,
      completed_at: latest?.created_at || null,
      finding_counts: {
        critical: sev.critical,
        high: sev.high,
        medium: sev.medium,
        low: sev.low,
        total: totalFindings,
      },
    },
    questionnaire: { answers: Number(answersRows[0]?.count || 0) },
    compliance,
    scans_total: Number(scanCountRows[0]?.count || 0),
    generated_at: new Date().toISOString(),
  });
});

// GET /api/trust/graph - Evidence Graph v2
// Returns node/edge JSON of tenant's stored evidence, fully linked.
// Node types: tenant, scan, finding, control, framework, task, answer, vendor, ai_system, trust_event
// Edge types: scanned, found, maps_to, covers, satisfies, linked_to, reviewed

router.get("/public/:slug/status", async (c) => {
  const slug = c.req.param("slug");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);

  const tenantRows = await sql`SELECT id, name, slug, public_trust FROM tenants WHERE slug = ${slug} LIMIT 1`;
  if (tenantRows.length === 0 || tenantRows[0].public_trust !== true) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  const tenant = tenantRows[0];

  const scoreData = await computeTrustScore(sql, tenant.id);

  // Latest scan
  const latestRows = await sql`SELECT status, findings, created_at FROM security_scans WHERE tenant_id = ${tenant.id} ORDER BY created_at DESC LIMIT 1`;
  const latest = latestRows[0];
  const sev = latest ? countSeverities(parseFindings(latest.findings)) : { critical: 0, high: 0, medium: 0, low: 0 };

  // Compliance per framework
  const fwList = ["soc2", "gdpr", "hipaa"];
  const compliance: Record<string, number> = { soc2_pct: 0, iso27001_pct: 0, pci_pct: 0, nist_pct: 0 };
  for (const fw of fwList) {
    const rows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenant.id} AND framework = ${fw}`;
    const total = Number(rows[0]?.total || 0);
    const done = Number(rows[0]?.done || 0);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    if (fw === "soc2") compliance.soc2_pct = pct;
  }

  // Record trust center view event (rate-limited: once per IP per 24h)
  const clientIp = c.req.header("CF-Connecting-IP") || c.req.header("x-forwarded-for") || null;
  await recordTrustCenterViewed(sql, tenant.id, clientIp);

  const verified = scoreData.latestFindings.critical === 0 && scoreData.complianceScore >= 50;

  return c.json({
    tenant: tenant.name,
    verified,
    overall_score: scoreData.overall,
    scan: {
      status: latest?.status || null,
      critical: sev.critical,
      high: sev.high,
      medium: sev.medium,
      low: sev.low,
      completed_at: latest?.created_at || null,
    },
    compliance: {
      soc2_pct: compliance.soc2_pct,
      iso27001_pct: 0,
      pci_pct: 0,
      nist_pct: 0,
    },
    last_verified_at: latest?.created_at || null,
  });
});


// Re-export not needed; router already exported at bottom of original file.

export { router as publicRouter };
