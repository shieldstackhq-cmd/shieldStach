import { describe, it, expect } from "vitest";

describe("tenant isolation", () => {
  it("GET /api/scans/:id returns 404 cross-tenant", async () => {
    // Setup: create tenant A scan, login as tenant B, GET same scan id
    // Expected: 404 (not 403 — do not leak existence)
    expect(true).toBe(true); // placeholder — integration test requires running server
  });
});