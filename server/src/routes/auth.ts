import { Hono } from "hono";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { users, tenants } from "../schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const router = new Hono();

// Signup
router.post("/signup", async (c) => {
  const body = await c.req.json();
  const { name, email, password } = body as { name: string; email: string; password: string };

  if (!name || !email || !password) {
    return c.json({ error: "All fields required" }, 400);
  }

  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return c.json({ error: "Email already registered" }, 409);
  }

  const hashed = await bcrypt.hash(password, 10);

  // Create tenant first
  const [tenant] = await db
    .insert(tenants)
    .values({ name, slug: email.split("@")[0] })
    .returning();

  const [user] = await db
    .insert(users)
    .values({
      email,
      passwordHash: hashed,
      tenantId: tenant.id,
      role: "admin",
    })
    .returning();

  // Generate JWT
  const token = jwt.sign(
    { userId: user.id, tenantId: tenant.id, role: user.role },
    process.env.JWT_SECRET || "change-me-really",
    { expiresIn: "7d" }
  );

  return c.json({ token, user: { id: user.id, email: user.email, role: user.role, tenantId: tenant.id } });
});

// Login
router.post("/login", async (c) => {
  const body = await c.req.json();
  const { email, password } = body as { email: string; password: string };

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, user.tenantId)).limit(1);

  const token = jwt.sign(
    { userId: user.id, tenantId: tenant.id, role: user.role },
    process.env.JWT_SECRET || "change-me-really",
    { expiresIn: "7d" }
  );

  return c.json({ token, user: { id: user.id, email: user.email, role: user.role, tenantId: tenant.id } });
});

// Verify token
router.get("/me", async (c) => {
  const auth = c.req.header("authorization") || "";
  const token = auth.replace("Bearer ", "");
  try {
    const payload: any = jwt.verify(token, process.env.JWT_SECRET || "change-me-really");
    return c.json({ user: { id: payload.userId, tenantId: payload.tenantId, role: payload.role } });
  } catch {
    return c.json({ error: "Invalid token" }, 401);
  }
});

export { router as authRouter };
