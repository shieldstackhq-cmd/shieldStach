// Evidence document upload, list, detail, and update routes.
import { Hono } from "hono";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";
import { sql } from "../lib/db";

const router = new Hono();

// Parse text for dates, control references, certification keywords
function parseDocument(text: string): Record<string, any> {
  const result: Record<string, any> = {};

  // Dates
  const datePatterns = [
    /\b(\d{4}-\d{2}-\d{2})\b/g,
    /\b(\d{1,2}\/\d{1,2}\/\d{4})\b/g,
  ];
  const dates: string[] = [];
  for (const pat of datePatterns) {
    let m;
    while ((m = pat.exec(text)) !== null) {
      dates.push(m[1]);
    }
  }
  if (dates.length) result.dates = [...new Set(dates)];

  // Control references (CC6.1, A.8.1, etc.)
  const controlPattern = /\b([A-Z]{1,3}\d*\.?\d+(?:\.\d+)?)\b/g;
  const controls: string[] = [];
  let m;
  while ((m = controlPattern.exec(text)) !== null) {
    const c = m[1];
    if (c.length >= 3 && /[A-Z]/.test(c) && /\d/.test(c)) {
      controls.push(c);
    }
  }
  if (controls.length) result.control_references = [...new Set(controls)];

  // Certification keywords
  const certKeywords = ["SOC 2", "ISO 27001", "HIPAA", "PCI DSS", "GDPR", "CCPA", "FedRAMP", "SOC 3"];
  const foundCerts = certKeywords.filter(kw => text.toLowerCase().includes(kw.toLowerCase()));
  if (foundCerts.length) result.certifications = foundCerts;

  // Policy titles (lines starting with "Policy:" or "1.0")
  const policyLines = text.split("\n").filter(line => /^\s*(Policy:|1\.0\s)/i.test(line.trim()));
  if (policyLines.length) result.policy_titles = policyLines.map(l => l.trim());

  return result;
}

// POST /api/documents/upload
router.post("/upload", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");

  let formData: FormData;
  try { formData = await c.req.formData(); } catch { return c.json({ error: "Invalid form data", code: 400 }, 400); }

  const file = formData.get("file") as File | null;
  const text = formData.get("text") as string | null;

  if (!file && !text) return c.json({ error: "file or text required", code: 400 }, 400);

  let filename = "document.txt";
  let mimeType = "text/plain";
  let fileSize = 0;
  let contentText = "";

  if (file) {
    filename = file.name;
    mimeType = file.type || "application/octet-stream";
    fileSize = file.size;
    if (fileSize > 5 * 1024 * 1024) return c.json({ error: "File too large (max 5MB)", code: 413 }, 413);
    const buf = await file.arrayBuffer();
    if (mimeType === "application/pdf") {
      // Minimal PDF text extraction: try to extract text between stream objects
      const raw = new TextDecoder().decode(buf);
      const textMatches = raw.match(/\(([^)]*)\)/g) || [];
      contentText = textMatches.map(m => m.slice(1, -1)).join(" ");
    } else {
      contentText = new TextDecoder().decode(buf);
    }
  }

  if (text) {
    contentText = text;
  }

  const parsedFields = parseDocument(contentText);

  const [row] = await sql`
    INSERT INTO document_evidence (tenant_id, filename, mime_type, file_size, content_text, parsed_fields, uploaded_by)
    VALUES (${tenantId}, ${filename}, ${mimeType}, ${fileSize}, ${contentText}, ${JSON.stringify(parsedFields)}::jsonb, ${userId})
    RETURNING id, filename, mime_type, file_size, parsed_fields, control_id, framework, status, created_at
  `;

  return c.json(row, 201);
});

// GET /api/documents
router.get("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const rows = await sql`
    SELECT id, filename, mime_type, file_size, parsed_fields, control_id, framework, status, created_at
    FROM document_evidence WHERE tenant_id = ${tenantId}
    ORDER BY created_at DESC
  `;
  return c.json(rows);
});

// GET /api/documents/:id
router.get("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const rows = await sql`
    SELECT * FROM document_evidence WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1
  `;
  if (rows.length === 0) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(rows[0]);
});

// PATCH /api/documents/:id
router.patch("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }

  const schema = z.object({
    control_id: z.string().optional(),
    framework: z.string().optional(),
    status: z.enum(["uploaded", "reviewed", "linked", "archived"]).optional(),
  }).strict();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const d = parsed.data;
  const [row] = await sql`
    UPDATE document_evidence SET
      control_id = COALESCE(${d.control_id ?? null}, control_id),
      framework = COALESCE(${d.framework ?? null}, framework),
      status = COALESCE(${d.status ?? null}, status)
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING *
  `;
  if (!row) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(row);
});

export { router as documentsRouter };
