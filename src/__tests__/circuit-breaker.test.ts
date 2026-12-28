import { describe, it, expect, vi, afterEach } from "vitest";
import { isBlocked, recordFailure, recordSuccess } from "../lib/circuit-breaker";

describe("circuit breaker", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("not blocked initially", () => {
    const target = "https://cb-test-1.local";
    const r = isBlocked(target);
    expect(r.blocked).toBe(false);
    expect(r.retryAfterSeconds).toBe(0);
  });

  it("3 consecutive failures block the target", () => {
    const target = "https://cb-test-2.local";
    recordFailure(target);
    recordFailure(target);
    recordFailure(target);
    const r = isBlocked(target);
    expect(r.blocked).toBe(true);
    expect(r.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("4th request returns 429 target_temporarily_blocked (breaker state)", () => {
    const target = "https://cb-test-3.local";
    recordFailure(target);
    recordFailure(target);
    recordFailure(target);
    // 4th attempt: breaker reports blocked → route returns 429 target_temporarily_blocked
    const r = isBlocked(target);
    expect(r.blocked).toBe(true);
    expect(r.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("resets after 10 minutes (mocked)", () => {
    const target = "https://cb-test-4.local";
    vi.useFakeTimers();
    const base = Date.now();
    recordFailure(target);
    recordFailure(target);
    recordFailure(target);
    expect(isBlocked(target).blocked).toBe(true);

    vi.setSystemTime(base + 10 * 60 * 1000 + 1000);
    const r = isBlocked(target);
    expect(r.blocked).toBe(false);
    vi.useRealTimers();
  });

  it("recordSuccess clears failures", () => {
    const target = "https://cb-test-5.local";
    recordFailure(target);
    recordFailure(target);
    recordSuccess(target);
    recordFailure(target);
    recordFailure(target);
    // only 2 consecutive failures after reset → not blocked
    expect(isBlocked(target).blocked).toBe(false);
  });
});
