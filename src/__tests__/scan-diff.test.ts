import { describe, it, expect } from "vitest";
import { diffFindings } from "../lib/scan-diff";
import type { Finding } from "../lib/scanner/owasp-map";

function f(overrides: Partial<Finding> = {}): Finding {
  return {
    severity: "medium",
    owasp_category: "A05",
    endpoint: "https://example.com/",
    evidence: "header missing",
    fix_suggestion: "Add header",
    confirmed: true,
    ...overrides,
  };
}

describe("diffFindings", () => {
  it("marks all current findings as new when previous is empty", () => {
    const current = [
      f({ owasp_category: "A05", endpoint: "https://example.com/a" }),
      f({ owasp_category: "A07", endpoint: "https://example.com/b" }),
    ];
    const diff = diffFindings([], current);
    expect(diff.new).toHaveLength(2);
    expect(diff.fixed).toHaveLength(0);
    expect(diff.still_open).toHaveLength(0);
  });

  it("marks all previous findings as fixed when current is empty", () => {
    const prev = [
      f({ owasp_category: "A05", endpoint: "https://example.com/a" }),
      f({ owasp_category: "A02", endpoint: "https://example.com/b" }),
    ];
    const diff = diffFindings(prev, []);
    expect(diff.new).toHaveLength(0);
    expect(diff.fixed).toHaveLength(2);
    expect(diff.still_open).toHaveLength(0);
  });

  it("returns new, fixed, and still open findings in a mixed diff", () => {
    const prev = [
      f({ owasp_category: "A05", endpoint: "https://example.com/stays" }),
      f({ owasp_category: "A02", endpoint: "https://example.com/fixed" }),
    ];
    const current = [
      f({ owasp_category: "A05", endpoint: "https://example.com/stays" }),
      f({ owasp_category: "A07", endpoint: "https://example.com/new" }),
    ];
    const diff = diffFindings(prev, current);
    expect(diff.new.map((x) => x.endpoint)).toEqual(["https://example.com/new"]);
    expect(diff.fixed.map((x) => x.endpoint)).toEqual(["https://example.com/fixed"]);
    expect(diff.still_open.map((x) => x.endpoint)).toEqual(["https://example.com/stays"]);
  });

  it("returns no change when findings are identical", () => {
    const prev = [f()];
    const current = [f()];
    const diff = diffFindings(prev, current);
    expect(diff.new).toHaveLength(0);
    expect(diff.fixed).toHaveLength(0);
    expect(diff.still_open).toHaveLength(1);
    expect(diff.still_open[0].severity_changed).toBeUndefined();
  });

  it("treats a severity change as still open with metadata, not a new finding", () => {
    const prev = [f({ severity: "low", endpoint: "https://example.com/same" })];
    const current = [f({ severity: "high", endpoint: "https://example.com/same" })];
    const diff = diffFindings(prev, current);
    expect(diff.new).toHaveLength(0);
    expect(diff.fixed).toHaveLength(0);
    expect(diff.still_open).toHaveLength(1);
    expect(diff.still_open[0].severity).toBe("high");
    expect(diff.still_open[0].severity_changed).toBe(true);
    expect(diff.still_open[0].previous_severity).toBe("low");
  });

  it("treats the same category on a different endpoint as separate findings", () => {
    const prev = [f({ owasp_category: "A05", endpoint: "https://example.com/a" })];
    const current = [f({ owasp_category: "A05", endpoint: "https://example.com/b" })];
    const diff = diffFindings(prev, current);
    expect(diff.new).toHaveLength(1);
    expect(diff.fixed).toHaveLength(1);
    expect(diff.still_open).toHaveLength(0);
  });
});
