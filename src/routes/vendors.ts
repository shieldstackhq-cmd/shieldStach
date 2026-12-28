// Vendor create, list, update, delete, report, and public trust-fetch routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";
import { runScanner } from "../lib/scanner";

const router = new Hono();

const vendorSchema = z.object({
  name: z.string().min(1),
  domain: z.string().min(1),
  category: z.string().optional(),
}).strict();

// POST /api/vendors - Create vendor and run unauthenticated scan
router.post("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = vendorSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { name, domain, category } = parsed.data;

  // Run unauthenticated scan via runScanner
  let riskLevel = "unknown";
  let findingsSummary: any = null;
  try {
    const targetUrl = `https://${domain}`;
    const scanData = await runScanner(targetUrl);
    const findings = scanData.findings || [];
    const counts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
    const missingHeaders: string[] = [];
    for (const f of findings) {
      const sev = String(f?.severity || "").toLowerCase();
      if (sev in counts) counts[sev]++;
      if (f?.owasp_category === "A05") {
        missingHeaders.push(f.evidence || f.owasp_category);
      }
    }
    findingsSummary = { counts, missing_headers: missingHeaders, total: findings.length };

    if (counts.critical > 0) riskLevel = "high";
    else if (counts.high > 0) riskLevel = "high";
    else if (counts.medium > 0) riskLevel = "medium";
    else riskLevel = "low";
  } catch { // fail-open: ignore non-critical failure
    riskLevel = "unknown";
    findingsSummary = { error: "scan_failed" };
  }

  const [vendor] = await sql`
    INSERT INTO vendors (tenant_id, name, domain, category, risk_level, last_checked_at, findings_summary)
    VALUES (${tenantId}, ${name}, ${domain}, ${category || null}, ${riskLevel}, now(), ${JSON.stringify(findingsSummary)})
    RETURNING *
  `;

  return c.json(vendor);
});

// GET /api/vendors - List vendors
router.get("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  const vendors = await sql`SELECT * FROM vendors WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`;
  return c.json(vendors);
});

// PATCH /api/vendors/:id - Update vendor
router.patch("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const vendorId = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = z.object({
    name: z.string().min(1).optional(),
    domain: z.string().min(1).optional(),
    category: z.string().optional(),
    risk_level: z.enum(["low", "medium", "high", "unknown"]).optional(),
    sub_processors: z.array(z.string()).optional(),
    certifications: z.array(z.string()).optional(),
  }).safeParse(body);

  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { name, domain, category, risk_level, sub_processors, certifications } = parsed.data;

  // Build update dynamically
  if (name !== undefined) await sql`UPDATE vendors SET name = ${name} WHERE id = ${vendorId} AND tenant_id = ${tenantId}`;
  if (domain !== undefined) await sql`UPDATE vendors SET domain = ${domain} WHERE id = ${vendorId} AND tenant_id = ${tenantId}`;
  if (category !== undefined) await sql`UPDATE vendors SET category = ${category} WHERE id = ${vendorId} AND tenant_id = ${tenantId}`;
  if (risk_level !== undefined) await sql`UPDATE vendors SET risk_level = ${risk_level} WHERE id = ${vendorId} AND tenant_id = ${tenantId}`;
  if (sub_processors !== undefined) await sql`UPDATE vendors SET sub_processors = ${JSON.stringify(sub_processors)}::jsonb WHERE id = ${vendorId} AND tenant_id = ${tenantId}`;
  if (certifications !== undefined) await sql`UPDATE vendors SET certifications = ${JSON.stringify(certifications)}::jsonb WHERE id = ${vendorId} AND tenant_id = ${tenantId}`;

  const [vendor] = await sql`SELECT * FROM vendors WHERE id = ${vendorId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!vendor) {
    return c.json({ error: "Vendor not found", code: 404 }, 404);
  }
  return c.json(vendor);
});

// DELETE /api/vendors/:id - Delete vendor
router.delete("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const vendorId = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);
  await sql`DELETE FROM vendors WHERE id = ${vendorId} AND tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

// GET /api/vendors/:id/report - JSON summary
router.get("/:id/report", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const vendorId = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);
  const [vendor] = await sql`SELECT * FROM vendors WHERE id = ${vendorId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!vendor) return c.json({ error: "Vendor not found", code: 404 }, 404);
  return c.json({
    id: vendor.id,
    name: vendor.name,
    domain: vendor.domain,
    category: vendor.category,
    risk_level: vendor.risk_level,
    last_checked_at: vendor.last_checked_at,
    findings_summary: vendor.findings_summary,
    sub_processors: vendor.sub_processors || [],
    certifications: vendor.certifications || [],
  });
});

// POST /api/vendors/:id/fetch-trust - parse vendor's public trust center pages (no storage)
router.post("/:id/fetch-trust", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const vendorId = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);
  const [vendor] = await sql`SELECT * FROM vendors WHERE id = ${vendorId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!vendor) return c.json({ error: "Vendor not found", code: 404 }, 404);

  const domain = String(vendor.domain || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const urls = [
    `https://${domain}/.well-known/security.txt`,
    `https://${domain}/trust`,
    `https://${domain}/security`,
    `https://${domain}/security.txt`,
  ];

  const certMatches = ["SOC 2", "SOC2", "ISO 27001", "ISO27001", "HIPAA", "PCI DSS", "FedRAMP"];
  const foundSub: string[] = [];
  const foundCerts = new Set<string>();
  let securityContact = "";
  const sources: string[] = [];

  for (const url of urls) {
    try {
      const res = await fetch(url, { method: "GET" });
      if (!res.ok) continue;
      sources.push(url);
      const text = await res.text();
      // security.txt Contact:
      const contactMatch = text.match(/^Contact:\s*(.+)$/im);
      if (contactMatch && !securityContact) securityContact = contactMatch[1].trim();
      // certifications exact matches
      for (const cm of certMatches) {
        if (text.includes(cm)) foundCerts.add(cm);
      }
      // sub-processors: look for JSON-LD keys or HTML headings followed by list
      const jsonLdMatch = text.match(/"sub[Pp]rocessors?"\s*:\s*\[([^\]]*)\]/);
      if (jsonLdMatch) {
        const items = jsonLdMatch[1].match(/"([^"]+)"/g);
        if (items) for (const it of items) foundSub.push(it.replace(/"/g, ""));
      }
      // HTML heading Sub-processors / Subprocessors followed by <ul><li>
      const headingMatch = text.match(/Sub[- ]?[Pp]rocessors?\s*:?\s*<ul[^>]*>([\s\S]*?)<\/ul>/i);
      if (headingMatch) {
        const lis = headingMatch[1].match(/<li[^>]*>([\s\S]*?)<\/li>/gi);
        if (lis) for (const li of lis) {
          const clean = li.replace(/<[^>]+>/g, "").trim();
          if (clean) foundSub.push(clean);
        }
      }
    } catch { // fail-open: ignore non-critical failure
      // ignore fetch errors
    }
  }

  return c.json({
    found: {
      sub_processors: Array.from(new Set(foundSub)),
      certifications: Array.from(foundCerts),
      security_contact: securityContact,
    },
    sources,
    fetched_at: new Date().toISOString(),
  });
});

export { router as vendorsRouter };
