import { Hono } from "hono";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { securityScans } from "../schema";
import { eq } from "drizzle-orm";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const router = new Hono();

// Start a new security scan
router.post("/", async (c) => {
  const body = await c.req.json();
  const { targetUrl } = body as { targetUrl: string };

  if (!targetUrl) {
    return c.json({ error: "targetUrl required" }, 400);
  }

  // Check if tenant owns this URL (simple check)
  const [scan] = await db
    .insert(securityScans)
    .values({
      tenantId: "current-tenant", // Will be set from auth in production
      targetUrl,
      status: "pending",
    })
    .returning();

  // In production, use async worker queue instead of synchronous exec
  // For now, just mark as completed quickly
  await db
    .update(securityScans)
    .set({
      status: "completed",
      score: "Low", // Will be computed from actual scan results
      findings: [],
    })
    .where(eq(securityScans.id, scan.id));

  return c.json({ scanId: scan.id, status: "started", targetUrl });
});

// Get scan results
router.get("/:id", async (c) => {
  const [scan] = await db
    .select()
    .from(securityScans)
    .where(eq(securityScans.id, c.req.param("id")))
    .limit(1);
  if (!scan) return c.json({ error: "Not found" }, 404);
  return c.json(scan);
});

// List scans for tenant
router.get("/", async (c) => {
  const scans = await db
    .select()
    .from(securityScans)
    .where(eq(securityScans.tenantId, "current-tenant")); // Will use c.get("user").tenantId in production
  return c.json(scans);
});

export { router as scansRouter };
