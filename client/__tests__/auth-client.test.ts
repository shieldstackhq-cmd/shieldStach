import { describe, it, expect, vi, beforeEach } from "vitest";

const store: Record<string, string> = {};

(globalThis as any).localStorage = {
  getItem: (k: string) => (k in store ? store[k] : null),
  setItem: (k: string, v: string) => {
    store[k] = v;
  },
  removeItem: (k: string) => {
    delete store[k];
  },
};

import { getToken, apiBase, authFetch } from "../lib/auth-client";

describe("client auth helper", () => {
  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];
    (globalThis as any).window = globalThis;
  });

  it("getToken returns the stored token", () => {
    store.token = "abc";
    expect(getToken()).toBe("abc");
  });

  it("getToken returns null when no token", () => {
    expect(getToken()).toBeNull();
  });

  it("apiBase returns a non-empty base URL", () => {
    expect(typeof apiBase()).toBe("string");
    expect(apiBase().length).toBeGreaterThan(0);
  });

  it("authFetch attaches Authorization and retries after 401 refresh", async () => {
    store.token = "old-token";
    store.refresh_token = "refresh-1";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ token: "new-token", refresh_token: "refresh-2" }),
      })
      .mockResolvedValueOnce({ ok: true, status: 200 });
    (globalThis as any).fetch = fetchMock;

    const res = await authFetch("/api/test");
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls.length).toBe(3);
    expect(store.token).toBe("new-token");
  });
});
