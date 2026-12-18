import { Hono } from "hono";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { tenants, users } from "../schema";
import { eq } from "drizzle-orm";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const router = new Hono();

// List tenants (own only for demo, admin can see all)
router.get("/", async (c) => {
  // For demo, return all tenants
  const list = await db.select().from(tenants);
  return c.json(list);
});

// Create tenant
router.post("/", async (c) => {
  const body = await c.req.json();
  const { name, slug } = body as { name: string; slug: string };

  if (!name || !slug) {
    return c.json({ error: "name and slug required" }, 400);
  }

  const [t] = await db.insert(tenants).values({ name, slug }).returning();
  return c.json(t);
});

// Get tenant by ID
router.get("/:id", async (c) => {
  const [t] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, c.req.param("id")))
    .limit(1);
  if (!t) return c.json({ error: "Not found" }, 404);
  return c.json(t);
});

// Update tenant
router.patch("/:id", async (c) => {
  const body = await c.req.json();
  const [t] = await db
    .update(tenants)
    .set(body as { name?: string; slug?: string })
    .where(eq(tenants.id, c.req.param("id")))
    .returning();
  if (!t) return c.json({ error: "Not found" }, 404);
  return c.json(t);
});

// Delete tenant
router.delete("/:id", async (c) => {
  const [t] = await db
    .delete(tenants)
    .where(eq(tenants.id, c.req.param("id")))
    .returning();
  if (!t) return c.json({ error: "Not found" }, 404);
  return c.json({ deleted: true });
});

export { router as tenantsRouter };
