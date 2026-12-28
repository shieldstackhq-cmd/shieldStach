// Shared API/route types.
// Roadmap: apply these incrementally to route handlers without changing
// observable behavior.

export type AppEnv = {
  Variables: {
    tenantId: string;
    userId: string;
    role: "owner" | "admin" | "member" | "viewer";
    scopes: string[];
    isSuperadmin: boolean;
  };
};

export type Bindings = {
  DATABASE_URL: string;
  JWT_SECRET: string;
  PADDLE_API_KEY: string;
  PADDLE_ENV: string;
  PADDLE_PRICE_STARTER: string;
  PADDLE_PRICE_GROWTH: string;
  PADDLE_WEBHOOK_SECRET: string;
  SCAN_CRED_KEY: string;
  MFA_KEY: string;
  RESEND_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  FOUNDER_EMAIL?: string;
  AUTH_RATE_LIMITER?: { limit: (o: { key: string }) => Promise<{ success: boolean }> };
  ENVIRONMENT?: string;
  TURNSTILE_SECRET_KEY?: string;
};

export type RouteEnv = {
  Bindings: Bindings;
  Variables: AppEnv["Variables"];
};

export interface ScanListRow {
  id: string;
  target_url: string;
  status: string;
  findings: unknown[];
  created_at: string;
}

export interface TenantMe {
  id: string;
  name: string;
  slug: string;
  plan: string;
  email_verified: boolean;
  guided_mode: boolean;
  public_trust: boolean;
  is_superadmin: boolean;
  created_at: string;
}

export interface TrustScoreResponse {
  overall: number;
  breakdown: Record<string, number>;
  evidence: Record<string, number>;
  explain: unknown[];
}

export interface GraphResponse {
  nodes: unknown[];
  edges: unknown[];
}

export interface VendorRow {
  id: string;
  name: string;
  domain: string;
  category: string;
  risk_level: string;
}

export interface AiSystemRow {
  id: string;
  name: string;
  provider: string;
  model: string;
  agent_type: string;
  permissions: unknown[];
  data_access: string[];
  has_human_review: boolean;
}
