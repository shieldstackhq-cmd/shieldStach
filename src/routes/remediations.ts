// Remediation proposal accept and reject routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";

const router = new Hono();

// POST /api/remediations/:id/accept
router.post("/:id/accept", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const proposalId = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);

  const [proposal] = await sql`
    UPDATE remediation_proposals
    SET status = 'accepted', applied_at = now()
    WHERE id = ${proposalId} AND tenant_id = ${tenantId} AND status = 'proposed'
    RETURNING *
  `;

  if (!proposal) {
    return c.json({ error: "Proposal not found or already decided", code: 404 }, 404);
  }

  return c.json({ id: proposal.id, status: proposal.status, applied_at: proposal.applied_at });
});

// POST /api/remediations/:id/reject
router.post("/:id/reject", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const proposalId = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);

  const [proposal] = await sql`
    UPDATE remediation_proposals
    SET status = 'rejected'
    WHERE id = ${proposalId} AND tenant_id = ${tenantId} AND status = 'proposed'
    RETURNING *
  `;

  if (!proposal) {
    return c.json({ error: "Proposal not found or already decided", code: 404 }, 404);
  }

  return c.json({ id: proposal.id, status: proposal.status });
});

export { router as remediationsRouter };
