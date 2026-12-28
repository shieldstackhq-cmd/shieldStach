import { describe, it, expect, beforeEach, vi } from "vitest";
import { Hono } from "hono";

type Prospect = {
  id: string;
  email: string;
  company: string | null;
  founder_name: string | null;
  source: string | null;
  stage: string;
  notes: string | null;
  replied_at: string | null;
  pilot_started_at: string | null;
  became_paying_at: string | null;
  lost_at: string | null;
  created_at: string;
  updated_at: string;
};

const state = vi.hoisted(() => ({
  prospects: [] as Prospect[],
  audits: [] as { action: string; target_id: string; metadata: string }[],
  isSuperadmin: true,
  seq: 0,
}));

vi.mock("@neondatabase/serverless", () => ({
  neon: () => (strings: TemplateStringsArray, ...values: unknown[]) => {
    const q = strings.join(" ").replace(/\s+/g, " ");
    if (q.includes("SELECT id, email, is_superadmin FROM users WHERE id")) {
      return Promise.resolve([
        { id: values[0], email: "admin@test.dev", is_superadmin: state.isSuperadmin },
      ]);
    }
    if (q.includes("INSERT INTO admin_audit_log")) {
      state.audits.push({
        action: String(values[1]),
        target_id: String(values[2]),
        metadata: String(values[3]),
      });
      return Promise.resolve([]);
    }
    if (q.includes("SELECT stage, COUNT(*)::int AS c FROM outreach_prospects GROUP BY stage")) {
      const grouped = new Map<string, number>();
      for (const p of state.prospects) grouped.set(p.stage, (grouped.get(p.stage) || 0) + 1);
      return Promise.resolve(Array.from(grouped.entries()).map(([stage, c]) => ({ stage, c })));
    }
    if (q.includes("SELECT * FROM outreach_prospects WHERE") && q.includes("ORDER BY created_at DESC")) {
      const stage = values[0] as string | null;
      const search = values[2] as string | null;
      const needle = search ? search.replace(/%/g, "").toLowerCase() : "";
      const rows = state.prospects.filter((p) => {
        if (stage && p.stage !== stage) return false;
        if (needle) {
          return (
            p.email.toLowerCase().includes(needle) ||
            (p.company || "").toLowerCase().includes(needle)
          );
        }
        return true;
      });
      return Promise.resolve(rows);
    }
    if (q.includes("SELECT * FROM outreach_prospects WHERE id =")) {
      const row = state.prospects.find((p) => p.id === values[0]);
      return Promise.resolve(row ? [row] : []);
    }
    if (q.includes("INSERT INTO outreach_prospects")) {
      const email = String(values[0]);
      if (state.prospects.some((p) => p.email === email)) {
        return Promise.reject(Object.assign(new Error("duplicate"), { code: "23505" }));
      }
      const now = new Date().toISOString();
      const row: Prospect = {
        id: `00000000-0000-4000-8000-${String(++state.seq).padStart(12, "0")}`,
        email,
        company: (values[1] as string | null) ?? null,
        founder_name: (values[2] as string | null) ?? null,
        source: String(values[3] ?? "cold_email"),
        stage: "contacted",
        notes: (values[4] as string | null) ?? null,
        replied_at: null,
        pilot_started_at: null,
        became_paying_at: null,
        lost_at: null,
        created_at: now,
        updated_at: now,
      };
      state.prospects.push(row);
      return Promise.resolve([row]);
    }
    if (q.includes("UPDATE outreach_prospects")) {
      const id = String(values[6]);
      const row = state.prospects.find((p) => p.id === id);
      if (!row) return Promise.resolve([]);
      row.stage = String(values[0]);
      row.notes = (values[1] as string | null) ?? null;
      row.replied_at = (values[2] as string | null) ?? null;
      row.pilot_started_at = (values[3] as string | null) ?? null;
      row.became_paying_at = (values[4] as string | null) ?? null;
      row.lost_at = (values[5] as string | null) ?? null;
      row.updated_at = new Date().toISOString();
      return Promise.resolve([row]);
    }
    if (q.includes("DELETE FROM outreach_prospects WHERE id")) {
      const idx = state.prospects.findIndex((p) => p.id === values[0]);
      if (idx === -1) return Promise.resolve([]);
      const [removed] = state.prospects.splice(idx, 1);
      return Promise.resolve([{ id: removed.id, email: removed.email }]);
    }
    return Promise.resolve([]);
  },
}));

import { adminOutreachRouter } from "../routes/admin-outreach";

const ENV = { DATABASE_URL: "postgres://mock" };
const PATH = "/api/admin/outreach";

function makeApp(userId = "admin-1") {
  const app = new Hono<{ Variables: { userId: string } }>();
  app.use("*", async (c, next) => {
    c.set("userId", userId);
    await next();
  });
  app.route(PATH, adminOutreachRouter as any);
  return app;
}

async function postProspect(body: Record<string, unknown>) {
  return makeApp().request(
    PATH,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    ENV
  );
}

describe("admin outreach routes", () => {
  beforeEach(() => {
    state.prospects = [];
    state.audits = [];
    state.isSuperadmin = true;
    state.seq = 0;
  });

  it("POST creates a prospect at stage contacted and writes an audit row", async () => {
    const res = await postProspect({
      email: "founder@acme.dev",
      company: "Acme",
      founder_name: "Ada",
      notes: "sent cold email",
    });
    expect(res.status).toBe(200);
    const body: any = await res.json();
    expect(body.prospect.email).toBe("founder@acme.dev");
    expect(body.prospect.stage).toBe("contacted");
    expect(body.prospect.company).toBe("Acme");
    expect(state.prospects).toHaveLength(1);
    expect(state.audits.some((a) => a.action === "outreach_created")).toBe(true);
  });

  it("POST returns 409 already_exists for a duplicate email", async () => {
    await postProspect({ email: "dup@acme.dev" });
    const res = await postProspect({ email: "dup@acme.dev" });
    expect(res.status).toBe(409);
    const body: any = await res.json();
    expect(body.error).toBe("already_exists");
    expect(body.code).toBe(409);
  });

  it("PATCH changes stage and auto-sets replied_at and pilot_started_at", async () => {
    const created: any = await (await postProspect({ email: "stage@acme.dev" })).json();
    const id = created.prospect.id;
    const app = makeApp();

    const repliedRes = await app.request(
      `${PATH}/${id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "replied" }),
      },
      ENV
    );
    expect(repliedRes.status).toBe(200);
    const replied: any = await repliedRes.json();
    expect(replied.prospect.stage).toBe("replied");
    expect(typeof replied.prospect.replied_at).toBe("string");

    const pilotRes = await app.request(
      `${PATH}/${id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "pilot", notes: "started pilot" }),
      },
      ENV
    );
    expect(pilotRes.status).toBe(200);
    const pilot: any = await pilotRes.json();
    expect(pilot.prospect.stage).toBe("pilot");
    expect(typeof pilot.prospect.pilot_started_at).toBe("string");
    expect(pilot.prospect.notes).toBe("started pilot");
    expect(state.audits.filter((a) => a.action === "outreach_stage_changed")).toHaveLength(2);
  });

  it("GET filters by stage and search and returns global counts", async () => {
    await postProspect({ email: "a@acme.dev", company: "Acme" });
    await postProspect({ email: "b@beta.dev", company: "Beta" });
    await postProspect({ email: "c@acme.dev", company: "Acme Corp" });
    const bId = state.prospects[1].id;
    await makeApp().request(
      `${PATH}/${bId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "replied" }),
      },
      ENV
    );

    const app = makeApp();
    const byStage: any = await (await app.request(`${PATH}?stage=replied`, {}, ENV)).json();
    expect(byStage.prospects).toHaveLength(1);
    expect(byStage.prospects[0].email).toBe("b@beta.dev");
    expect(byStage.counts).toEqual({ contacted: 2, replied: 1, pilot: 0, paying: 0, lost: 0 });

    const bySearch: any = await (await app.request(`${PATH}?q=acme`, {}, ENV)).json();
    expect(bySearch.prospects.map((p: any) => p.email).sort()).toEqual(["a@acme.dev", "c@acme.dev"]);
    expect(bySearch.counts.contacted).toBe(2);
  });

  it("DELETE removes the prospect and writes an audit row", async () => {
    const created: any = await (await postProspect({ email: "del@acme.dev" })).json();
    const id = created.prospect.id;
    const res = await makeApp().request(`${PATH}/${id}`, { method: "DELETE" }, ENV);
    expect(res.status).toBe(200);
    const body: any = await res.json();
    expect(body.success).toBe(true);
    expect(state.prospects).toHaveLength(0);
    expect(state.audits.some((a) => a.action === "outreach_deleted")).toBe(true);
  });

  it("non-admin gets 403 on every endpoint", async () => {
    state.isSuperadmin = false;
    const app = makeApp("user-1");
    const listRes = await app.request(PATH, {}, ENV);
    expect(listRes.status).toBe(403);
    const listBody: any = await listRes.json();
    expect(listBody.error).toBe("superadmin_required");
    const postRes = await postProspect({ email: "blocked@acme.dev" });
    expect(postRes.status).toBe(403);
  });
});
