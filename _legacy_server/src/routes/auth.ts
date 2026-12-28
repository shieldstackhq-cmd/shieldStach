import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { users, tenants } from "../schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const router = new Hono();

// Signup
router.post("/signup", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as any;
  const name = body.name || body.tenant_name || body.tenantName;
  const { email, password } = body as { email: string; password: string };

  if (!name || !email || !password) {
    return c.json({ error: "All fields required" }, 400);
  }

  const existing = await sql`SELECT * FROM users WHERE email = ${email} LIMIT 1`;
  if (existing.length > 0) {
    return c.json({ error: "Email already registered" }, 409);
  }

  const hashed = await bcrypt.hash(password, 10);

  // Create tenant first
  const [tenant] = await sql`INSERT INTO tenants (name, slug) VALUES (${name}, ${email.split("@")[0]}) RETURNING *`;

  const [user] = await sql`INSERT INTO users (email, password_hash, tenant_id, role) VALUES (${email}, ${hashed}, ${tenant.id}, 'admin') RETURNING *`;

  // Generate JWT
  const token = jwt.sign(
    { userId: user.id, tenantId: tenant.id, role: user.role, jti: crypto.randomUUID() },
    (c.env as any).JWT_SECRET,
    { expiresIn: "7d", algorithm: "HS256" }
  );

  return c.json({ token, user: { id: user.id, email: user.email, role: user.role, tenantId: tenant.id } });
});

// Login
router.post("/login", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as any;
  const { email, password } = body as { email: string; password: string };

  const [user] = await sql`SELECT * FROM users WHERE email = ${email} LIMIT 1`;
  if (!user) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const [tenant] = await sql`SELECT * FROM tenants WHERE id = ${user.tenant_id} LIMIT 1`;

  const token = jwt.sign(
    { userId: user.id, tenantId: tenant.id, role: user.role, jti: crypto.randomUUID() },
    (c.env as any).JWT_SECRET,
    { expiresIn: "7d", algorithm: "HS256" }
  );

  return c.json({ token, user: { id: user.id, email: user.email, role: user.role, tenantId: tenant.id } });
});

// Verify token
router.get("/me", async (c) => {
  const auth = c.req.header("authorization") || "";
  const token = auth.replace("Bearer ", "");
  try {
    const sql = neon((c.env as any).DATABASE_URL);
    const payload: any = jwt.verify(token, (c.env as any).JWT_SECRET);
    const [tenant] = await sql`SELECT plan, public_trust, slug FROM tenants WHERE id = ${payload.tenantId} LIMIT 1`;
    const scansThisMonth = await sql`SELECT count(*) AS c FROM security_scans WHERE tenant_id = ${payload.tenantId} AND created_at >= date_trunc('month', now())`;
    return c.json({ plan: tenant.plan, scans_this_month: scansThisMonth[0]?.c ?? 0, scan_limit: tenant.plan === 'free' ? 1 : -1, public_trust: tenant.public_trust, slug: tenant.slug });
  } catch {
    return c.json({ error: "Invalid token" }, 401);
  }
});

export { router as authRouter };