import { describe, it, expect } from "vitest";
import app from "../index";

describe("global error handler", () => {
  it("returns 500 internal_error with no stack or message leak", async () => {
    app.get("/__test_throw", () => {
      throw new Error("boom-secret-sql-detail");
    });
    const res = await app.request("/__test_throw");
    expect(res.status).toBe(500);
    const body: any = await res.json();
    expect(body.error).toBe("internal_error");
    expect(body.code).toBe(500);
    expect(JSON.stringify(body)).not.toContain("boom-secret-sql-detail");
  });

  it("returns JSON 404 not_found for unknown routes", async () => {
    const res = await app.request("/definitely-not-a-route");
    expect(res.status).toBe(404);
    const body: any = await res.json();
    expect(body.error).toBe("not_found");
    expect(body.code).toBe(404);
  });
});
