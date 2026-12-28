import { describe, it, expect } from "vitest";
import { isSafeTarget } from "../src/lib/scanner/ssrf-guard";

describe("SSRF guard", () => {
  it("rejects localhost", () => {
    expect(isSafeTarget("http://localhost:3000/test")).toBe(false);
  });

  it("rejects 127.0.0.1", () => {
    expect(isSafeTarget("http://127.0.0.1:3000/test")).toBe(false);
  });

  it("rejects 169.254.169.254", () => {
    expect(isSafeTarget("http://169.254.169.254/latest/meta-data/")).toBe(false);
  });

  it("rejects file:// protocol", () => {
    expect(isSafeTarget("file:///etc/passwd")).toBe(false);
  });

  it("rejects gopher:// protocol", () => {
    expect(isSafeTarget("gopher://example.com/")).toBe(false);
  });

  it("allows https://public.example.com", () => {
    expect(isSafeTarget("https://public.example.com/test")).toBe(true);
  });

  it("allows https://www.google.com", () => {
    expect(isSafeTarget("https://www.google.com/search")).toBe(true);
  });
});