#!/usr/bin/env python3
import re

p = "src/routes/auth.ts"
s = open(p).read()
orig = s

s = s.replace(
    'import { Hono } from "hono";\nimport { z } from "zod";',
    'import { Hono } from "hono";\nimport type { Context } from "hono";\nimport { z } from "zod";\nimport type { RouteEnv, Bindings } from "../lib/types";\n\ntype JwtPayloadLite = { mfa_pending?: boolean; refresh?: boolean; userId: string; tenantId: string; role: string };'
)
s = s.replace("const router = new Hono();", "const router = new Hono<RouteEnv>();")
s = s.replace("(c.env as any).DATABASE_URL", "c.env.DATABASE_URL")
s = s.replace("(c as any).get(", "c.get(")
s = s.replace("const env = c.env as any;", "const env = c.env;")
s = s.replace("const body = await c.req.json() as any;", "const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;")
s = s.replace("const response: any = {", "const response: Record<string, unknown> = {")
s = s.replace("(payload as any)", "(payload as JwtPayloadLite)")
s = s.replace("key as any", "key as unknown as BufferSource")
s = s.replace("message as any", "message as unknown as BufferSource")
s = s.replace("const getMfaKey = async (env: any): Promise<CryptoKey>", "const getMfaKey = async (env: Bindings): Promise<CryptoKey>")
s = s.replace("const sendEmail = async (env: any, to: string, subject: string, html: string): Promise<boolean>", "const sendEmail = async (env: Bindings, to: string, subject: string, html: string): Promise<boolean>")
s = s.replace("sessions.slice(1).map((s: any) => s.id)", "sessions.slice(1).map((s: { id: string }) => s.id)")
s = s.replace("sessions.map((s: any) => ({", "sessions.map((s: { id: string; user_agent: string | null; ip: string | null; created_at: string; last_used_at: string | null }) => ({")
s = s.replace("(parsed.data as any)?.turnstile_token", "(parsed.data as { turnstile_token?: string })?.turnstile_token")

open(p, "w").write(s)
print("changed:", s != orig)
