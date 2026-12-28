// Database schema definitions (types only - queries use neon sql directly)
import { sql as sqlBuilder } from "drizzle-orm";

// Type definitions for the database tables
// These are used for TypeScript inference; actual queries use neon sql strings

export const tenants = {
  id: "id" as const,
  name: "name" as const,
  slug: "slug" as const,
  plan: "plan" as const,
  createdAt: "created_at" as const,
};

export const users = {
  id: "id" as const,
  tenantId: "tenant_id" as const,
  email: "email" as const,
  passwordHash: "password_hash" as const,
  role: "role" as const,
  createdAt: "created_at" as const,
};

export const securityScans = {
  id: "id" as const,
  tenantId: "tenant_id" as const,
  targetUrl: "target_url" as const,
  status: "status" as const,
  score: "score" as const,
  findings: "findings" as const,
  createdAt: "created_at" as const,
};

export const complianceTasks = {
  id: "id" as const,
  tenantId: "tenant_id" as const,
  framework: "framework" as const,
  task: "task" as const,
  completed: "completed" as const,
  createdAt: "created_at" as const,
};

export type Tenant = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  createdAt: string;
};

export type User = {
  id: string;
  tenantId: string;
  email: string;
  passwordHash: string;
  role: string;
  createdAt: string;
};

export type SecurityScan = {
  id: string;
  tenantId: string;
  targetUrl: string;
  status: string;
  score: string | null;
  findings: string[];
  createdAt: string;
};

export type ComplianceTask = {
  id: string;
  tenantId: string;
  framework: string;
  task: string;
  completed: boolean;
  createdAt: string;
};