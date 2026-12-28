// Superadmin outreach tracker: list, create, update stage, and delete prospects.
import { Hono } from "hono";
import type { Context } from "hono";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { z } from "zod";
import { requireSuperadmin } from "../middleware/auth";
import { internal } from "../lib/errors";
import type { RouteEnv } from "../lib/types";

const router = new Hono<RouteEnv>();

const STAGES = ["contacted", "replied", "pilot", "paying", "lost"] as const;
type Stage = (typeof STAGES)[number];

const listQuerySchema = z.object({
  stage: z.enum(STAGES).optional(),
  q: z.string().max(200).optional(),
}).strict();

const createSchema = z.object({
  email: z.string().email().max(320),
  company: z.string().max(200).nullable().optional(),
  founder_name: z.string().max(200).nullable().optional(),
  source: z.string().max(100).optional(),
  notes: z.string().max(4000).nullable().optional(),
}).strict();

const timestampField = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), { message: "Invalid datetime" })
  .nullable()
  .optional();

const patchSchema = z.object({
  stage: z.enum(STAGES).optional(),
  notes: z.string().max(4000).nullable().optional(),
  replied_at: timestampField,
  pilot_started_at: timestampField,
  became_paying_at: timestampField,
  lost_at: timestampField,
}).strict();

const emptySchema = z.object({}).strict();

async function writeAdminAudit(
  sql: NeonQueryFunction<false, false>,
  adminUserId: string,
  action: string,
  prospectId: string,
  metadata: Record<string, unknown>
): Promise<void> {
  await sql`
    INSERT INTO admin_audit_log (admin_user_id, action, target_type, target_id, metadata, created_at)
    VALUES (${adminUserId}, ${action}, 'outreach_prospect', ${prospectId}, ${JSON.stringify(metadata)}, NOW())
  `;
}

// GET /api/admin/outreach?stage=&q=
router.get("/", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL);
    const stage = c.req.query("stage") || undefined;
    const q = c.req.query("q") || undefined;
    const parsed = listQuerySchema.safeParse({
      ...(stage ? { stage } : {}),
      ...(q ? { q } : {}),
    });
    if (!parsed.success) {
      return c.json({ error: "invalid_input", code: 400, details: parsed.error.flatten() }, 400);
    }

    const stageFilter = parsed.data.stage || null;
    const search = parsed.data.q ? `%${parsed.data.q}%` : null;
    const prospects = await sql`
      SELECT * FROM outreach_prospects
      WHERE (${stageFilter}::text IS NULL OR stage = ${stageFilter})
        AND (${search}::text IS NULL OR email ILIKE ${search} OR company ILIKE ${search})
      ORDER BY created_at DESC
    `;

    const countRows = await sql`SELECT stage, COUNT(*)::int AS c FROM outreach_prospects GROUP BY stage`;
    const counts: Record<Stage, number> = { contacted: 0, replied: 0, pilot: 0, paying: 0, lost: 0 };
    for (const row of countRows) {
      const key = String(row.stage) as Stage;
      if (key in counts) counts[key] = Number(row.c || 0);
    }

    return c.json({ prospects, counts });
  } catch (e) {
    console.error("Admin outreach list error:", e);
    return internal(c, e);
  }
});

// POST /api/admin/outreach
router.post("/", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: "invalid_json", code: 400 }, 400);
    }
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_input", code: 400, details: parsed.error.flatten() }, 400);
    }

    const sql = neon(c.env.DATABASE_URL);
    const { email, company, founder_name, source, notes } = parsed.data;
    try {
      const [prospect] = await sql`
        INSERT INTO outreach_prospects (email, company, founder_name, source, stage, notes)
        VALUES (${email}, ${company ?? null}, ${founder_name ?? null}, ${source ?? "cold_email"}, 'contacted', ${notes ?? null})
        RETURNING *
      `;
      await writeAdminAudit(sql, String(c.get("userId") || ""), "outreach_created", String(prospect.id), { email });
      return c.json({ prospect }, 200);
    } catch (e: unknown) {
      if ((e as { code?: string })?.code === "23505") {
        return c.json({ error: "already_exists", code: 409 }, 409);
      }
      throw e;
    }
  } catch (e) {
    console.error("Admin outreach create error:", e);
    return internal(c, e);
  }
});

// PATCH /api/admin/outreach/:id
router.patch("/:id", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: "invalid_json", code: 400 }, 400);
    }
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_input", code: 400, details: parsed.error.flatten() }, 400);
    }
    if (Object.keys(parsed.data).length === 0) {
      return c.json({ error: "invalid_input", code: 400 }, 400);
    }

    const sql = neon(c.env.DATABASE_URL);
    const id = c.req.param("id") || "";
    if (!z.string().uuid().safeParse(id).success) {
      return c.json({ error: "prospect_not_found", code: 404 }, 404);
    }
    const [existing] = await sql`SELECT * FROM outreach_prospects WHERE id = ${id}`;
    if (!existing) {
      return c.json({ error: "prospect_not_found", code: 404 }, 404);
    }

    const fromStage = String(existing.stage);
    const nextStage = parsed.data.stage ?? (fromStage as Stage);
    const nowIso = new Date().toISOString();
    const pickTimestamp = (
      provided: string | null | undefined,
      existingValue: unknown,
      stageMatches: boolean
    ): string | null => {
      if (provided !== undefined) return provided ? new Date(provided).toISOString() : null;
      if (existingValue) return new Date(String(existingValue)).toISOString();
      return stageMatches ? nowIso : null;
    };

    const notes = parsed.data.notes !== undefined ? parsed.data.notes : existing.notes ?? null;
    const repliedAt = pickTimestamp(parsed.data.replied_at, existing.replied_at, nextStage === "replied");
    const pilotStartedAt = pickTimestamp(parsed.data.pilot_started_at, existing.pilot_started_at, nextStage === "pilot");
    const becamePayingAt = pickTimestamp(parsed.data.became_paying_at, existing.became_paying_at, nextStage === "paying");
    const lostAt = pickTimestamp(parsed.data.lost_at, existing.lost_at, nextStage === "lost");

    const [prospect] = await sql`
      UPDATE outreach_prospects
      SET stage = ${nextStage},
          notes = ${notes},
          replied_at = ${repliedAt},
          pilot_started_at = ${pilotStartedAt},
          became_paying_at = ${becamePayingAt},
          lost_at = ${lostAt},
          updated_at = now()
      WHERE id = ${id}
      RETURNING *
    `;

    await writeAdminAudit(sql, String(c.get("userId") || ""), "outreach_stage_changed", id, {
      from_stage: fromStage,
      to_stage: nextStage,
    });

    return c.json({ prospect }, 200);
  } catch (e) {
    console.error("Admin outreach update error:", e);
    return internal(c, e);
  }
});

// DELETE /api/admin/outreach/:id
router.delete("/:id", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const parsed = emptySchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_input", code: 400 }, 400);
    }

    const sql = neon(c.env.DATABASE_URL);
    const id = c.req.param("id") || "";
    if (!z.string().uuid().safeParse(id).success) {
      return c.json({ error: "prospect_not_found", code: 404 }, 404);
    }
    const [deleted] = await sql`DELETE FROM outreach_prospects WHERE id = ${id} RETURNING id, email`;
    if (!deleted) {
      return c.json({ error: "prospect_not_found", code: 404 }, 404);
    }

    await writeAdminAudit(sql, String(c.get("userId") || ""), "outreach_deleted", id, { email: deleted.email });
    return c.json({ success: true }, 200);
  } catch (e) {
    console.error("Admin outreach delete error:", e);
    return internal(c, e);
  }
});

export { router as adminOutreachRouter };
