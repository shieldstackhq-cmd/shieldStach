import { Hono } from "hono";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

export const verifyAuth = async (c: any, next: () => Promise<void>) => {
  const authHeader = c.req.header("authorization") || "";
  const token = authHeader.replace("Bearer ", "");

  if (!token) {
    return c.json({ error: "Missing token" }, 401);
  }

  try {
    const payload: any = jwt.verify(token, process.env.JWT_SECRET || "change-me-really");
    c.set("user", {
      userId: payload.userId,
      tenantId: payload.tenantId,
      role: payload.role,
    });
    await next();
  } catch (err) {
    return c.json({ error: "Invalid token" }, 401);
  }
};

// Rate limiter middleware
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export const rateLimiter = (maxRequests: number, windowMs: number) => {
  return async (c: any, next: () => Promise<void>) => {
    const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || "unknown";
    const now = Date.now();
    const record = rateLimitStore.get(ip);

    if (!record || now > record.resetAt) {
      rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs });
      await next();
      return;
    }

    if (record.count >= maxRequests) {
      return c.json({ error: "Too many requests" }, 429);
    }

    record.count++;
    await next();
  };
};
