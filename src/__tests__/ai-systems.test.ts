import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
}));

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    neon: () =>
      mockSql((q, values) => {
        if (q.includes("ALTER TABLE ai_systems")) return [];
        if (q.includes("INSERT INTO ai_systems")) {
          return [
            {
              id: "agent-1",
              tenant_id: values[0],
              name: values[1],
              provider: values[2],
              model: values[3],
              agent_type: values[4],
              permissions: JSON.parse(String(values[5])),
              data_access: values[6],
              has_human_review: values[7],
            },
          ];
        }
        if (q.includes("SELECT * FROM ai_systems") && q.includes("agent_type IS NOT NULL")) {
          return state.rows.filter((r) => r.agent_type && r.agent_type !== "model");
        }
        if (q.includes("SELECT * FROM ai_systems WHERE tenant_id")) return state.rows;
        return [];
      }),
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { aiSystemsRouter } from "../routes/ai-systems";

const ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api/ai-systems", aiSystemsRouter);
}

async function ownerToken() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("ai-systems routes", () => {
  beforeEach(() => {
    state.rows = [];
  });

  it("POST /api/ai-systems/agent creates an agent with permissions and data_access", async () => {
    const res = await (await app()).request(
      "/api/ai-systems/agent",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Support Bot",
          provider: "openai",
          agent_type: "custom",
          permissions: [{ resource: "tickets", action: "write" }],
          data_access: ["customer_data"],
        }),
      },
      ENV
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      id: string;
      name: string;
      permissions: { resource: string; action: string }[];
      data_access: string[];
    };
    expect(body.id).toBe("agent-1");
    expect(body.name).toBe("Support Bot");
    expect(body.permissions).toEqual([{ resource: "tickets", action: "write" }]);
    expect(body.data_access).toContain("customer_data");
  });

  it("GET /api/ai-systems/risk-summary returns agent counts", async () => {
    state.rows = [
      {
        id: "agent-1",
        agent_type: "custom",
        permissions: [{ resource: "tickets", action: "write" }],
        data_access: ["customer_data"],
        has_human_review: false,
        has_output_logging: true,
      },
      {
        id: "model-1",
        agent_type: "model",
        data_classes: ["PII"],
        has_human_review: false,
        has_output_logging: true,
      },
    ];
    const res = await (await app()).request(
      "/api/ai-systems/risk-summary",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      total_systems: number;
      agents_total: number;
      high_risk_agents: number;
      agents_with_customer_data: number;
      risk_level: string;
    };
    expect(body.total_systems).toBe(2);
    expect(body.agents_total).toBe(1);
    expect(body.agents_with_customer_data).toBe(1);
    expect(body.high_risk_agents).toBe(1);
    expect(body.risk_level).toBe("high");
  });

  it("GET /api/ai-systems/agents returns only agents", async () => {
    state.rows = [
      { id: "agent-1", agent_type: "custom" },
      { id: "model-1", agent_type: "model" },
    ];
    const res = await (await app()).request(
      "/api/ai-systems/agents",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string }[];
    expect(body).toHaveLength(1);
    expect(body[0].id).toBe("agent-1");
  });
});
