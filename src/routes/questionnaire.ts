// Questionnaire template answer, batch, review, CSV export, and AI-assist routes.
import { Hono } from "hono";
import { z } from "zod";
import { authMiddleware, requireScope } from "../middleware/auth";
import { sql, query } from "../lib/db";
import { neon } from "@neondatabase/serverless";
import { scoreAnswer } from "../lib/confidence";
import { emitTrustEvent } from "../lib/trust";

const router = new Hono<{ Variables: { tenantId: string; userId: string; role: string; scopes: string[]; mfa_verified: boolean } }>();

const questionnaireSchema = z.object({
  question_text: z.string().min(1),
  framework: z.enum(["soc2", "gdpr", "hipaa"]),
}).strict();

router.post("/answer", authMiddleware, requireScope("questionnaire:write"), async (c) => {
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as any;
  const parsed = questionnaireSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400 }, 400);
  }

  const { question_text, framework } = parsed.data;

  const prevAnswers = await sql`
    SELECT answer_text FROM questionnaire_answers
    WHERE tenant_id = ${tenantId} AND framework = ${framework}
    ORDER BY created_at DESC LIMIT 20
  `;

  const history = prevAnswers.map((r: any) => r.answer_text);

  const { answer, score } = scoreAnswer(question_text, history);

  const inserted = await sql`
    INSERT INTO questionnaire_answers (tenant_id, question_text, answer_text, confidence_score, framework)
    VALUES (${tenantId}, ${question_text}, ${answer}, ${score}, ${framework})
    RETURNING id
  `;
  await emitTrustEvent(sql, tenantId, "answer_saved", inserted[0]?.id || null, { framework });

  return c.json({
    answer_text: answer,
    confidence_score: score,
    template_match_score: score,
    source: "template",
    disclaimer:
      "Template answers are starting points. They are not verified claims about your security posture. Review each answer before submitting to a buyer.",
  });
});

router.get("/answers", authMiddleware, requireScope("questionnaire:read"), async (c) => {
  const tenantId = (c as any).get("tenantId");
  const framework = c.req.query("framework");

  let queryStr = "SELECT question_text, answer_text, confidence_score, framework, 'template' AS source, created_at FROM questionnaire_answers WHERE tenant_id = $1";
  const params: any[] = [tenantId];

  if (framework) {
    queryStr += " AND framework = $2";
    params.push(framework);
  }

  const rows = await query(queryStr, params);

  return c.json(rows);
});

const batchSchema = z.object({
  questions: z.array(z.string().min(1)).min(1).max(200),
}).strict();

router.post("/batch", authMiddleware, requireScope("questionnaire:write"), async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);

  // Plan check: starter+
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  const plan = tenant?.plan ?? "free";
  if (plan === "free") {
    return c.json({ error: "plan_forbidden", code: 403 }, 403);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = batchSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const questions = parsed.data.questions;

  const prevAnswers = await sql`
    SELECT answer_text FROM questionnaire_answers
    WHERE tenant_id = ${tenantId}
    ORDER BY created_at DESC LIMIT 20
  `;
  const history = prevAnswers.map((r: any) => r.answer_text);

  const results: any[] = [];
  for (const q of questions) {
    const { answer, score } = scoreAnswer(q, history);
    // insert questionnaire answer
    const inserted = await sql`
      INSERT INTO questionnaire_answers (tenant_id, question_text, answer_text, confidence_score, framework)
      VALUES (${tenantId}, ${q}, ${answer}, ${score}, 'soc2')
      RETURNING id
    `;
    const ansId = inserted[0]?.id;
    // insert review row
    const reviewRows = await sql`
      INSERT INTO questionnaire_reviews (tenant_id, question_text, answer_text, template_match, status)
      VALUES (${tenantId}, ${q}, ${answer}, ${score}, 'draft')
      RETURNING id
    `;
    results.push({
      question: q,
      answer,
      template_match: score,
      source: "template" as const,
      answer_id: ansId,
      review_id: reviewRows[0]?.id,
    });
  }

  return c.json({
    results,
    disclaimer: "Batch questionnaire parsing returns template answers only. Every answer must be reviewed by the customer before submission.",
  });
});

// GET /api/questionnaire/reviews?status=draft
router.get("/reviews", authMiddleware, requireScope("questionnaire:read"), async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  const status = c.req.query("status");
  let rows: any[];
  if (status) {
    rows = await sql`SELECT * FROM questionnaire_reviews WHERE tenant_id = ${tenantId} AND status = ${status} ORDER BY created_at DESC`;
  } else {
    rows = await sql`SELECT * FROM questionnaire_reviews WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`;
  }
  return c.json(rows);
});

// PATCH /api/questionnaire/reviews/:id
router.patch("/reviews/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = z.object({
    status: z.enum(["approved", "rejected"]),
    notes: z.string().optional(),
  }).safeParse(body);

  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { status, notes } = parsed.data;
  const reviewedBy = (c as any).get("userId");

  await sql`
    UPDATE questionnaire_reviews
    SET status = ${status}, reviewed_by = ${reviewedBy}, reviewed_at = now(), notes = ${notes || null}
    WHERE id = ${id} AND tenant_id = ${tenantId}
  `;

  const [row] = await sql`SELECT * FROM questionnaire_reviews WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!row) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(row);
});

// GET /api/questionnaire/reviews/export?status=approved&format=csv
router.get("/reviews/export", authMiddleware, requireScope("questionnaire:read"), async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  const status = c.req.query("status") || "approved";
  const format = c.req.query("format") || "csv";

  const rows = await sql`
    SELECT question_text, answer_text, template_match, status, reviewed_at
    FROM questionnaire_reviews
    WHERE tenant_id = ${tenantId} AND status = ${status}
    ORDER BY created_at DESC
  `;

  if (format !== "csv") {
    return c.json(rows);
  }

  // Build CSV
  const header = "question_text,answer_text,template_match,status,reviewed_at";
  const lines = [header];
  for (const r of rows) {
    const q = String(r.question_text || "").replace(/"/g, '""');
    const a = String(r.answer_text || "").replace(/"/g, '""');
    lines.push(`"${q}","${a}",${r.template_match},${r.status},${r.reviewed_at || ""}`);
  }
  const csv = lines.join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": 'attachment; filename="questionnaire-approved.csv"',
    },
  });
});

// POST /api/questionnaire/ai-assist
// AI-assisted answer generation with requires_review flag
router.post("/ai-assist", authMiddleware, requireScope("questionnaire:write"), async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);

  // Rate limit: 10 AI-assisted answers per tenant per hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const rateRows = await sql`
    SELECT COUNT(*)::int AS count FROM ai_assist_log
    WHERE tenant_id = ${tenantId} AND created_at > ${oneHourAgo}
  `;
  const rateCount = Number(rateRows[0]?.count || 0);
  if (rateCount >= 10) {
    return c.json({ error: "rate_limited", retry_after: 3600, code: 429 }, 429);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = z.object({
    question_text: z.string().min(1),
    framework: z.string().optional().default("soc2"),
    context: z.string().optional(),
  }).safeParse(body);

  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { question_text, framework, context } = parsed.data;

  const { generateAI } = await import("../lib/ai-provider");

  const systemPrompt = `You are a security questionnaire assistant. Given a question, return a draft answer that is specific, factual, and references the control it maps to. Do not invent certifications. If the answer requires evidence the customer has not provided, say 'Requires evidence: <what is needed>'.`;

  const userPrompt = context
    ? `Question: ${question_text}\nFramework: ${framework}\nContext: ${context}`
    : `Question: ${question_text}\nFramework: ${framework}`;

  try {
    const result = await generateAI((c.env as any), [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ]);

    // Log the AI assist call
    try {
      await sql`
        INSERT INTO ai_assist_log (tenant_id, question_text, framework, created_at)
        VALUES (${tenantId}, ${question_text}, ${framework}, now())
      `;
    } catch { /* table may not exist */ }

    return c.json({
      answer: result.text,
      match_score: 0,
      source: "ai_assisted",
      requires_review: true,
    });
  } catch (e: any) {
    // Fallback: return template answer
    const prevAnswers = await sql`
      SELECT answer_text FROM questionnaire_answers
      WHERE tenant_id = ${tenantId} AND framework = ${framework}
      ORDER BY created_at DESC LIMIT 20
    `;
    const history = prevAnswers.map((r: any) => r.answer_text);
    const { scoreAnswer } = await import("../lib/confidence");
    const { answer, score } = scoreAnswer(question_text, history);
    return c.json({
      answer,
      match_score: score,
      source: "ai_assisted",
      requires_review: true,
    });
  }
});

export { router as questionnaireRouter };
