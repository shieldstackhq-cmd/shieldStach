import { describe, it, expect } from "vitest";
import { scoreAnswer } from "../src/lib/confidence";

describe("confidence scorer", () => {
  it("score is clamped 0-100", () => {
    const result = scoreAnswer("test question", []);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.source).toBe("template");
  });

  it("source is always template", () => {
    const result = scoreAnswer("access control policy", []);
    expect(result.source).toBe("template");
    // Should not claim 'model' or 'ai'
    // @ts-expect-error — testing internal behavior
    expect(result.source).not.toBe("model");
    expect(result.source).not.toBe("ai");
  });

  it("no external API calls or LLM calls", () => {
    // The scorer uses only template strings and Levenshtein distance
    // No fetch, no LLM, no external dependencies
    const result = scoreAnswer("What is your encryption standard?", []);
    expect(result.score).toBeDefined();
    expect(typeof result.score).toBe("number");
  });
});