import { describe, it, expect } from "vitest";
import { isSafeTarget, isBlockedIp, canonicalizeIp } from "../lib/scanner/ssrf-guard";

describe("ssrf guard", () => {
  const blocked = [
    "http://127.0.0.1/",
    "http://[::1]/",
    "http://169.254.169.254/latest/meta-data",
    "http://localhost/",
    "http://localhost:3000/",
    "file:///etc/passwd",
    "gopher://127.0.0.1/",
    "http://0.0.0.0/",
    "http://224.0.0.1/",
    "http://[::ffff:127.0.0.1]/",
    "http://[::ffff:7f00:1]/",
    "http://localtest.me/",
    "http://foo.localtest.me/",
  ];

  for (const url of blocked) {
    it(`rejects ${url}`, () => {
      expect(isSafeTarget(url)).toBe(false);
    });
  }

  it("allows a normal public URL", () => {
    expect(isSafeTarget("https://example.com/")).toBe(true);
  });

  it("canonicalizes IPv4-mapped IPv6", () => {
    expect(canonicalizeIp("::ffff:7f00:1")).toBe("127.0.0.1");
    expect(canonicalizeIp("::ffff:127.0.0.1")).toBe("127.0.0.1");
    expect(canonicalizeIp("[::1]")).toBe("::1");
  });

  it("blocks private and loopback IPs directly", () => {
    expect(isBlockedIp("127.0.0.1")).toBe(true);
    expect(isBlockedIp("10.0.0.1")).toBe(true);
    expect(isBlockedIp("192.168.1.1")).toBe(true);
    expect(isBlockedIp("169.254.169.254")).toBe(true);
    expect(isBlockedIp("8.8.8.8")).toBe(false);
  });
});
