import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  lastRunAt: null as string | null,
  updates: 0,
}));

vi.mock("@neondatabase/serverless", () => ({
  neon: () => (strings: TemplateStringsArray, ..._values: unknown[]) => {
    const q = strings.join(" ");
    if (q.includes("SELECT key, last_run_at FROM cron_state")) {
      return Promise.resolve([{ key: "weekly_digest", last_run_at: state.lastRunAt }]);
    }
    if (q.includes("INSERT INTO cron_state")) {
      state.lastRunAt = new Date().toISOString();
      state.updates++;
      return Promise.resolve([]);
    }
    let c = 0;
    if (q.includes("FROM tenants WHERE created_at")) c = 3;
    else if (q.includes("FROM pilot_activations WHERE started_at")) c = 2;
    else if (q.includes("FROM security_scans")) c = 11;
    else if (q.includes("FROM share_link_events")) c = 7;
    else if (q.includes("FROM trust_events")) c = 5;
    else if (q.includes("FROM outreach_prospects WHERE created_at")) c = 14;
    else if (q.includes("FROM outreach_prospects WHERE replied_at")) c = 4;
    else if (q.includes("FROM outreach_prospects WHERE pilot_started_at")) c = 1;
    else if (q.includes("FROM outreach_prospects WHERE became_paying_at")) c = 1;
    else if (q.includes("FROM tenants WHERE plan IN")) c = 6;
    else if (q.includes("FROM tenants")) c = 120;
    else if (q.includes("FROM pilot_activations WHERE ends_at")) c = 2;
    return Promise.resolve([{ c }]);
  },
}));

import { maybeSendWeeklyDigest } from "../lib/weekly-digest";

const ENV = {
  DATABASE_URL: "postgres://mock",
  RESEND_API_KEY: "re_test",
  FOUNDER_EMAIL: "founder@shieldstack.dev",
};

describe("weekly digest", () => {
  beforeEach(() => {
    state.lastRunAt = null;
    state.updates = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the digest when last_run_at is older than 6 days and updates cron_state", async () => {
    state.lastRunAt = new Date(Date.now() - 8 * 86400000).toISOString();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    const result = await maybeSendWeeklyDigest(ENV);

    expect(result.sent).toBe(true);
    expect(result.email_sent).toBe(true);
    expect(result.stats).toEqual({
      signups: 3,
      pilot_activations: 2,
      scans: 11,
      share_link_views: 7,
      trust_center_views: 5,
      outreach_contacted: 14,
      outreach_replied: 4,
      outreach_pilot: 1,
      outreach_paying: 1,
      total_tenants: 120,
      total_paying: 6,
      pilot_active_count: 2,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    const payload = JSON.parse(String(init.body));
    expect(payload.to).toEqual(["founder@shieldstack.dev"]);
    expect(payload.subject).toBe("ShieldX weekly — 3 signups, 2 pilots, 6 paying");
    expect(payload.html).toContain("/admin/outreach");
    expect(payload.html).toContain("/admin/overview");
    expect(state.updates).toBe(1);
    expect(state.lastRunAt).not.toBeNull();
  });

  it("skips when last_run_at is within the last 6 days", async () => {
    state.lastRunAt = new Date(Date.now() - 1 * 86400000).toISOString();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await maybeSendWeeklyDigest(ENV);

    expect(result).toEqual({ sent: false });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.updates).toBe(0);
  });

  it("skips the email but still updates cron_state when RESEND_API_KEY is unset", async () => {
    state.lastRunAt = null;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await maybeSendWeeklyDigest({ DATABASE_URL: "postgres://mock" });

    expect(result.sent).toBe(true);
    expect(result.email_sent).toBe("not_configured");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.updates).toBe(1);
    expect(warn).toHaveBeenCalled();
  });
});
