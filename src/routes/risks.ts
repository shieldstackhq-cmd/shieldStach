// Risk register create, list, summary, update, and delete routes.
import { Hono } from "hono";
import { authMiddleware, requireRole } from "../middleware/auth";
import { z } from "zod";
import { sql } from "../lib/db";

const router = new Hono();

const riskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  likelihood: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  status: z.enum(["open", "mitigated", "accepted", "closed"]).optional(),
  owner: z.string().max(200).optional(),
  mitigation: z.string().max(5000).optional(),
}).strict();

router.post("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }
  const parsed = riskSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const { title, description, likelihood, impact, status, owner, mitigation } = parsed.data;
  const [row] = await sql`
    INSERT INTO risks (tenant_id, title, description, likelihood, impact, status, owner, mitigation)
    VALUES (${tenantId}, ${title}, ${description || null}, ${likelihood}, ${impact}, ${status || 'open'}, ${owner || null}, ${mitigation || null})
    RETURNING *
  `;
  return c.json(row, 201);
});

router.get("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const rows = await sql`SELECT * FROM risks WHERE tenant_id = ${tenantId} ORDER BY score DESC, created_at ASC`;
  return c.json(rows);
});

router.get("/summary", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const rows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'open')::int AS open, COUNT(*) FILTER (WHERE score >= 15)::int AS high_score_count, COALESCE(AVG(score), 0)::numeric(10,2) AS average_score FROM risks WHERE tenant_id = ${tenantId}`;
  const r = rows[0];
  return c.json({
    total: Number(r?.total || 0),
    open: Number(r?.open || 0),
    high_score_count: Number(r?.high_score_count || 0),
    average_score: Number(r?.average_score || 0),
  });
});

router.patch("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }
  const parsed = riskSchema.partial().safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const d = parsed.data;
  const [row] = await sql`
    UPDATE risks SET
      title = COALESCE(${d.title ?? null}, title),
      description = COALESCE(${d.description ?? null}, description),
      likelihood = COALESCE(${d.likelihood ?? null}, likelihood),
      impact = COALESCE(${d.impact ?? null}, impact),
      status = COALESCE(${d.status ?? null}, status),
      owner = COALESCE(${d.owner ?? null}, owner),
      mitigation = COALESCE(${d.mitigation ?? null}, mitigation),
      updated_at = now()
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING *
  `;
  if (!row) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(row);
});

router.delete("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const result = await sql`DELETE FROM risks WHERE id = ${id} AND tenant_id = ${tenantId} RETURNING id`;
  if (result.length === 0) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json({ success: true });
});

export { router as risksRouter };
