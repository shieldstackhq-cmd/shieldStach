import { describe, it, expect } from "vitest";
import { requireScope } from "../middleware/auth";

function makeCtx(scopes: string[]) {
  const c: any = { get: (k: string) => (k === "scopes" ? scopes : undefined) };
  c.json = (body: any, status: number) => new Response(JSON.stringify(body), { status });
  return c;
}

describe("requireScope", () => {
  it("calls next when the required scope is present", async () => {
    const mw = requireScope("scans:read");
    const c = makeCtx(["scans:read"]);
    let called = false;
    await mw(c, async () => {
      called = true;
    });
    expect(called).toBe(true);
  });

  it("returns 403 scope_insufficient when the required scope is missing", async () => {
    const mw = requireScope("scans:write");
    const c = makeCtx(["scans:read"]);
    let called = false;
    let status = 0;
    let body: any;
    const origJson = c.json;
    c.json = (b: any, s: number) => {
      body = b;
      status = s;
      return origJson(b, s);
    };
    await mw(c, async () => {
      called = true;
    });
    expect(called).toBe(false);
    expect(status).toBe(403);
    expect(body.error).toBe("scope_insufficient");
    expect(body.code).toBe(403);
  });

  it("allows any scope when the list is empty only if the scope matches", async () => {
    const mw = requireScope("trust:read");
    const c = makeCtx([]);
    let called = false;
    let status = 0;
    c.json = (b: any, s: number) => {
      status = s;
      return new Response(JSON.stringify(b), { status: s });
    };
    await mw(c, async () => {
      called = true;
    });
    expect(called).toBe(false);
    expect(status).toBe(403);
  });
});
