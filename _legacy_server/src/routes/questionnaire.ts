import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import jwt from "jsonwebtoken";

const router = new Hono();

// GET /answers - tenant-scoped rows from questionnaire_answers
router.get("/answers", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  if (!tenantId) {
    return c.json({ error: "Missing tenantId" }, 401);
  }
  const framework = c.req.query("framework");
  let rows;
  if (framework) {
    rows = await sql`SELECT question_text, answer_text, confidence_score, framework, created_at FROM questionnaire_answers WHERE tenant_id = ${tenantId} AND framework = ${framework}`;
  } else {
    rows = await sql`SELECT question_text, answer_text, confidence_score, framework, created_at FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
  }
  return c.json(rows);
});

export { router as questionnaireRouter };