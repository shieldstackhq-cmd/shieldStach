// Security scan create, list, detail, comment, assignment, and fix-proposal routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { authMiddleware, requireScope } from "../middleware/auth";
import { runScanner } from "../lib/scanner";
import { isSafeTargetAsync } from "../lib/scanner/ssrf-guard";
import { emitTrustEvent } from "../lib/trust";
import { isBlocked, recordFailure, recordSuccess } from "../lib/circuit-breaker";
import { deliverWebhooks } from "./webhooks";
import { deliverAlert } from "../lib/alerts";
import { getScanCredKey } from "../lib/crypto";
import { propagateScanFindings, ensureV3Tables } from "../lib/trust-graph-v3";
import { internal } from "../lib/errors";
import { diffFindings, parseFindings, recordScanDiff } from "../lib/scan-diff";

const router = new Hono<{ Variables: { tenantId: string; userId: string; role: string; scopes: string[]; mfa_verified: boolean } }>();

// Get scans for tenant
router.get("/", authMiddleware, requireScope("scans:read"), async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const tenantId = c.get("tenantId") as string;
  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 401 }, 401);
  }
  const all = await sql`SELECT * FROM security_scans WHERE tenant_id = ${tenantId}`;
  return c.json(all);
});

// Create scan
router.post("/", authMiddleware, requireScope("scans:write"), async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  let body: any = {};
  try { body = await c.req.json(); } catch { body = {}; }
  const tenantId = c.get("tenantId") as string;
  const targetUrl = (body?.targetUrl || body?.target_url) as string;
  if (!tenantId || !targetUrl) {
    return c.json({ error: "invalid_input", details: [{ path: ["targetUrl"], message: "Required" }], code: 400 }, 400);
  }
  // Check if tenant is paused
  const [tenantCheck] = await sql`SELECT paused_until FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (tenantCheck?.paused_until && new Date(tenantCheck.paused_until) > new Date()) {
    const resumeUrl = `https://shieldex.dev/dashboard`;
    return c.json({ error: "tenant_paused", resume_url: resumeUrl, code: 403 }, 403);
  }
  // Per-tenant daily scan cap
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  const plan = tenant?.plan ?? "free";
  const dailyLimits = { free: 1, starter: 25, growth: 200, enterprise: -1 };
  const dailyLimit = (dailyLimits as Record<string, number>)[plan] ?? 1;
  if (dailyLimit > 0) {
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setUTCDate(todayEnd.getUTCDate() + 1);
    const count = await sql`SELECT COUNT(*)::int AS c FROM security_scans WHERE tenant_id = ${tenantId} AND created_at >= ${todayStart} AND created_at < ${todayEnd}`;
    const dailyCap = Number(count[0]?.c || 0);
    if (dailyCap >= dailyLimit) {
      const secondsUntilMidnight = Math.ceil((todayEnd.getTime() - Date.now()) / 1000);
      return c.json({ error: "scan_limit_reached", which: "daily", retry_after_seconds: secondsUntilMidnight, code: 402 }, 402, { "Retry-After": String(secondsUntilMidnight) });
    }
  }
  // SSRF guard: reject private IPs, localhost, non-http protocols (after DNS resolution)
  if (!(await isSafeTargetAsync(targetUrl))) {
    return c.json({ error: "unsafe_target", code: 400 }, 400);
  }
  try {
    // Plan-based scan limits
    const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    const plan = tenant?.plan ?? "free";
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
    const thisMonthScans = await sql`SELECT count(*) AS c FROM security_scans WHERE tenant_id = ${tenantId} AND created_at >= ${monthStart}`;
    if (plan === "free" && (thisMonthScans[0]?.c ?? 0) >= 1) {
      return c.json({ error: "scan_limit_reached", which: "monthly", code: 402 }, 402);
    }
    if (plan === "starter" && (thisMonthScans[0]?.c ?? 0) >= 25) {
      return c.json({ error: "starter_scan_limit", code: 429 }, 429);
    }
    if (plan === "growth" && (thisMonthScans[0]?.c ?? 0) >= 200) {
      return c.json({ error: "growth_scan_limit", code: 429 }, 429);
    }

    // Look up credential if provided
    let authPayload = undefined;
    if (body.credential_id) {
      const [cred] = await sql`SELECT type, encrypted_value FROM scan_credentials WHERE id = ${body.credential_id} AND tenant_id = ${tenantId} LIMIT 1`;
      if (cred) {
        const kid = cred.kid || 'global';
        try {
          const key = await getScanCredKey(c.env as { DATABASE_URL: string }, kid);
          const [iv, ...ctParts] = cred.encrypted_value.split(":");
          const ctB64 = ctParts.join(":");
          const rawCt = new Uint8Array(atob(ctB64).split('').map((c: string) => c.charCodeAt(0)));
          const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(atob(iv).split('').map((c: string) => c.charCodeAt(0))) }, key, rawCt);
          const val = new TextDecoder().decode(decrypted);
          if (cred.type === "bola_pair") {
            const bola = JSON.parse(val);
            authPayload = { auth_pair: { a: bola.a_value, b: bola.b_value, target_path: bola.target_path } };
          } else {
            authPayload = { auth: { type: cred.type, value: val } };
          }
        } catch (e) {
          console.error("Credential decrypt failed:", e);
        }
      }
    }

    // Circuit breaker check
    const cb = isBlocked(targetUrl);
    if (cb.blocked) {
      return c.json({ error: "target_temporarily_blocked", retry_after_seconds: cb.retryAfterSeconds, code: 429 }, 429, { "Retry-After": String(cb.retryAfterSeconds) });
    }

    // Run scanner synchronously inside POST handler — await before returning
    let result;
    try {
      result = await runScanner(targetUrl);
    } catch (e) {
      recordFailure(targetUrl);
      throw e;
    }
    const { findings, status } = result;
    recordSuccess(targetUrl);

    // Write status="complete" (or "partial" on timeout) and findings in same request
    const [scan] = await sql`
      INSERT INTO security_scans (tenant_id, target_url, status, findings)
      VALUES (${tenantId}, ${targetUrl}, ${status}, ${JSON.stringify(findings)})
      RETURNING *
    `;
    const diffResult = await recordScanDiff(sql, tenantId, targetUrl, scan.id, findings);
    await emitTrustEvent(sql, tenantId, "scan_created", scan.id, {
      status,
      finding_count: findings.length,
      diff_new_count: diffResult.new_count,
      diff_fixed_count: diffResult.fixed_count,
      diff_still_open_count: diffResult.still_open_count,
    });

    // Deliver webhooks for scan completion
    try {
      await deliverWebhooks(c.env as { DATABASE_URL: string }, tenantId, "scan_completed", {
        scan_id: scan.id,
        target_url: targetUrl,
        status,
        finding_count: findings.length,
      });
    } catch (e) {
      console.error("Webhook delivery failed:", e);
    }

    // Deliver alerts for new findings only (first scan alerts all findings).
    for (const f of diffResult.alert_findings) {
      try {
        await deliverAlert(c.env as { DATABASE_URL: string }, tenantId, f);
      } catch (e) {
        console.error("Alert delivery failed:", e);
      }
    }

    for (const f of findings) {
      await emitTrustEvent(sql, tenantId, "finding_added", scan.id, {
        category: f.owasp_category,
        severity: f.severity,
      });
    }

    // Trust Graph v3: propagate findings to vendors and AI systems (best-effort)
    try {
      await ensureV3Tables(sql);
      await propagateScanFindings(sql, tenantId, scan.id);
    } catch (e) {
      console.error("Trust Graph v3 propagation failed:", e);
    }

    return c.json({
      ...scan,
      diff: {
        has_previous: diffResult.has_previous,
        new_count: diffResult.new_count,
        fixed_count: diffResult.fixed_count,
        still_open_count: diffResult.still_open_count,
      },
    });
  } catch (e) {
    return internal(c, e);
  }
});

// GET /api/scans/:id/diff - compare this scan with the previous scan on the same target
router.get("/:id/diff", authMiddleware, async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const id = c.req.param("id");
  const tenantId = c.get("tenantId") as string;
  const [scan] = await sql`SELECT * FROM security_scans WHERE id = ${id} LIMIT 1`;
  if (!scan) {
    return c.json({ error: "Scan not found", code: 404 }, 404);
  }
  if (scan.tenant_id !== tenantId) {
    return c.json({ error: "Not found", code: 404 }, 404);
  }
  const [row] = await sql`
    SELECT * FROM scan_diffs
    WHERE scan_id = ${id} AND tenant_id = ${tenantId}
    ORDER BY created_at DESC
    LIMIT 1
  `;
  if (!row) {
    return c.json({ has_previous: false, new_count: 0, fixed_count: 0, still_open_count: 0 });
  }
  const base = {
    has_previous: true,
    scan_id: row.scan_id,
    prev_scan_id: row.prev_scan_id,
    prev_scan_created_at: null as unknown,
    new_count: Number(row.new_findings || 0),
    fixed_count: Number(row.fixed_findings || 0),
    still_open_count: Number(row.still_open_findings || 0),
    created_at: row.created_at,
  };
  const details = c.req.query("details") === "true";
  if (!details) {
    return c.json(base);
  }
  const [prevScan] = await sql`
    SELECT id, findings, created_at FROM security_scans
    WHERE id = ${row.prev_scan_id} AND tenant_id = ${tenantId}
    LIMIT 1
  `;
  base.prev_scan_created_at = prevScan?.created_at ?? null;
  const diff = diffFindings(
    parseFindings(prevScan?.findings),
    parseFindings(scan.findings)
  );
  return c.json({
    ...base,
    new_count: diff.new.length,
    fixed_count: diff.fixed.length,
    still_open_count: diff.still_open.length,
    new: diff.new,
    fixed: diff.fixed,
    still_open: diff.still_open,
  });
});

// Get scan
router.get("/:id", authMiddleware, async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const id = c.req.param("id");
  const tenantId = c.get("tenantId") as string;
  const [scan] = await sql`SELECT * FROM security_scans WHERE id = ${id} LIMIT 1`;
  if (!scan) {
    return c.json({ error: "Scan not found", code: 404 }, 404);
  }
  if (scan.tenant_id !== tenantId) {
    return c.json({ error: "Not found", code: 404 }, 404);
  }
  return c.json(scan);
});

const commentSchema = z.object({
  body: z.string().min(1).max(2000),
}).strict();

// POST /api/scans/:id/comments
router.post("/:id/comments", authMiddleware, async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const tenantId = c.get("tenantId") as string;
  const userId = c.get("userId");
  const scanId = c.req.param("id") as string;

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(scanId)) {
    return c.json({ error: "Invalid scan ID", code: 400 }, 400);
  }

  // Verify scan belongs to tenant
  const [scan] = await sql`SELECT id FROM security_scans WHERE id = ${scanId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!scan) {
    return c.json({ error: "Scan not found", code: 404 }, 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const [comment] = await sql`INSERT INTO scan_comments (scan_id, tenant_id, user_id, comment) VALUES (${scanId}, ${tenantId}, ${userId}, ${parsed.data.body}) RETURNING *`;
  return c.json({ id: comment.id, scan_id: comment.scan_id, user_id: comment.user_id, body: comment.comment, created_at: comment.created_at }, 201);
});

// POST /api/scans/:id/findings/:findingIndex/propose-fix
router.post("/:id/findings/:findingIndex/propose-fix", authMiddleware, async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const tenantId = c.get("tenantId") as string;
  const scanId = c.req.param("id") as string;
  const findingIndex = c.req.param("findingIndex");

  // Validate UUID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(scanId)) {
    return c.json({ error: "Invalid scan ID", code: 400 }, 400);
  }

  // Verify scan belongs to tenant
  const [scan] = await sql`SELECT id FROM security_scans WHERE id = ${scanId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!scan) {
    return c.json({ error: "Scan not found", code: 404 }, 404);
  }

  let findings = [];
  try {
    const scanRow = await sql`SELECT findings FROM security_scans WHERE id = ${scanId} LIMIT 1`;
    if (scanRow.length > 0 && typeof scanRow[0].findings === "string") {
      findings = JSON.parse(scanRow[0].findings);
    } else if (Array.isArray(scanRow[0].findings)) {
      findings = scanRow[0].findings;
    }
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Failed to read findings", code: 500 }, 500);
  }

  if (findings.length === 0 || Number(findingIndex) >= findings.length) {
    return c.json({ error: "Finding not found", total: findings.length, code: 404 }, 404);
  }

  const finding = findings[Number(findingIndex)];
  let kind: string;
  let diff: string;

  if (finding.owasp_category === "A05") {
    kind = "a05_headers";
    // Generate next.config.js headers() snippet
    const headerName = finding.severity || "X-Content-Type-Options";
    diff = `headers: {
  "${headerName}": "nosniff"
}`;
  } else if (finding.owasp_category === "A02") {
    kind = "a02_hsts";
    // Generate vercel.json redirect snippet
    diff = `redirects:\n  - source: /\n    destination: https://example.com\n    permanent: true`;
  } else {
    kind = "manual";
    diff = finding.suggested_fix || "No suggested fix available";
  }

  await sql`INSERT INTO remediation_proposals (tenant_id, finding_id, scan_id, kind, diff, status, created_at)
    VALUES (${tenantId}, ${finding.owasp_category || "unknown"}, ${scanId}, ${kind}, ${diff}, 'proposed', now())`;

  const [maxRow] = await sql`SELECT id FROM remediation_proposals WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 1`;

  return c.json({ kind, diff, proposalId: maxRow?.id });
});

// GET /api/scans/:id/comments
router.get("/:id/comments", authMiddleware, async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const tenantId = c.get("tenantId") as string;
  const scanId = c.req.param("id") as string;
  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(scanId)) {
    return c.json({ error: "Invalid scan ID", code: 400 }, 400);
  }
  // Verify scan belongs to tenant
  const [scan] = await sql`SELECT id FROM security_scans WHERE id = ${scanId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!scan) {
    return c.json({ error: "Scan not found", code: 404 }, 404);
  }
  const comments = await sql`SELECT id, scan_id, user_id, comment, created_at FROM scan_comments WHERE scan_id = ${scanId} AND tenant_id = ${tenantId} ORDER BY created_at ASC`;
  return c.json(comments);
});

// PATCH /api/scans/:id/assign {user_id}
router.patch("/:id/assign", authMiddleware, async (c) => {
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const tenantId = c.get("tenantId") as string;
  const userId = c.get("userId");
  const scanId = c.req.param("id") as string;

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(scanId)) {
    return c.json({ error: "Invalid scan ID", code: 400 }, 400);
  }

  // Verify scan belongs to tenant
  const [scan] = await sql`SELECT id FROM security_scans WHERE id = ${scanId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!scan) {
    return c.json({ error: "Scan not found", code: 404 }, 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = z.object({ user_id: z.string().uuid() }).strict().safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  // Verify user belongs to tenant
  const [user] = await sql`SELECT id FROM users WHERE id = ${parsed.data.user_id} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!user) {
    return c.json({ error: "Invalid user_id", code: 400 }, 400);
  }

  // Check if assignment exists
  const [existing] = await sql`SELECT id FROM scan_assignments WHERE scan_id = ${scanId} AND tenant_id = ${tenantId} LIMIT 1`;
  let assignment;
  if (existing) {
    [assignment] = await sql`UPDATE scan_assignments SET user_id = ${parsed.data.user_id}, assigned_at = now() WHERE scan_id = ${scanId} AND tenant_id = ${tenantId} RETURNING *`;
  } else {
    [assignment] = await sql`INSERT INTO scan_assignments (scan_id, tenant_id, user_id, assigned_at) VALUES (${scanId}, ${tenantId}, ${parsed.data.user_id}, now()) RETURNING *`;
  }

  return c.json({ scan_id: assignment.scan_id, user_id: assignment.user_id, assigned_at: assignment.assigned_at });
});

export { router as scansRouter };
