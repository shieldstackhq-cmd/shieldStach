import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  plan: "growth",
  history: [] as { answer_text: string }[],
  reviewStatus: "approved",
  exportRows: [] as {
    question_text: string;
    answer_text: string;
    template_match: number;
    status: string;
    reviewed_at: string | null;
  }[],
  queries: [] as string[],
}));

function neonHandler(q: string, values: unknown[]) {
  state.queries.push(q);
  if (q.includes("SELECT plan FROM tenants")) return [{ plan: state.plan }];
  if (q.includes("SELECT answer_text FROM questionnaire_answers")) return state.history;
  if (q.includes("INSERT INTO questionnaire_answers")) return [{ id: "answer-1" }];
  if (q.includes("INSERT INTO questionnaire_reviews")) return [{ id: "review-1" }];
  if (q.includes("UPDATE questionnaire_reviews")) {
    state.reviewStatus = String(values[0] || "approved");
    return [];
  }
  if (q.includes("SELECT * FROM questionnaire_reviews WHERE id")) {
    return [
      {
        id: "review-1",
        question_text: "Do you have SOC 2?",
        answer_text: "Template answer",
        template_match: 80,
        status: state.reviewStatus,
        notes: null,
      },
    ];
  }
  if (q.includes("SELECT question_text, answer_text, template_match") && q.includes("FROM questionnaire_reviews")) {
    return state.exportRows;
  }
  if (q.includes("INSERT INTO trust_events")) return [];
  return [];
}

function dbHandler(q: string) {
  state.queries.push(q);
  if (q.includes("SELECT answer_text FROM questionnaire_answers")) return state.history;
  if (q.includes("INSERT INTO questionnaire_answers")) return [{ id: "answer-1" }];
  if (q.includes("INSERT INTO trust_events")) return [];
  return [];
}

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return { neon: () => mockSql((q, values) => neonHandler(q, values)) };
});

vi.mock("../lib/db", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    sql: mockSql((q) => dbHandler(q)),
    query: async () => [],
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { questionnaireRouter } from "../routes/questionnaire";

const ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api/questionnaire", questionnaireRouter);
}

async function ownerToken() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("questionnaire routes", () => {
  beforeEach(() => {
    state.plan = "growth";
    state.history = [];
    state.reviewStatus = "approved";
    state.exportRows = [];
    state.queries = [];
  });

  it("POST /api/questionnaire/answer returns a template answer and a 0-100 confidence score", async () => {
    const res = await (await app()).request(
      "/api/questionnaire/answer",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question_text: "Do you encrypt data at rest?", framework: "soc2" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      answer_text: string;
      confidence_score: number;
      template_match_score: number;
      source: string;
    };
    expect(typeof body.answer_text).toBe("string");
    expect(body.answer_text.length).toBeGreaterThan(0);
    expect(body.confidence_score).toBeGreaterThanOrEqual(0);
    expect(body.confidence_score).toBeLessThanOrEqual(100);
    expect(body.template_match_score).toBe(body.confidence_score);
    expect(body.source).toBe("template");
  });

  it("POST /api/questionnaire/batch returns a results array", async () => {
    const res = await (await app()).request(
      "/api/questionnaire/batch",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ questions: ["Do you encrypt data?", "Do you log access?"] }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      results: { question: string; answer: string; source: string }[];
    };
    expect(Array.isArray(body.results)).toBe(true);
    expect(body.results).toHaveLength(2);
    expect(body.results.every((r) => r.source === "template")).toBe(true);
  });

  it("PATCH /api/questionnaire/reviews/:id approves a review", async () => {
    state.reviewStatus = "draft";
    const res = await (await app()).request(
      "/api/questionnaire/reviews/review-1",
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "approved" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string; status: string };
    expect(body.id).toBe("review-1");
    expect(body.status).toBe("approved");
  });

  it("PATCH /api/questionnaire/reviews/:id rejects a review", async () => {
    state.reviewStatus = "draft";
    const res = await (await app()).request(
      "/api/questionnaire/reviews/review-1",
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "rejected" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe("rejected");
  });

  it("GET /api/questionnaire/reviews/export returns CSV", async () => {
    state.exportRows = [
      {
        question_text: "Do you have SOC 2?",
        answer_text: "Template answer",
        template_match: 80,
        status: "approved",
        reviewed_at: "2026-12-27T00:00:00.000Z",
      },
    ];
    const res = await (await app()).request(
      "/api/questionnaire/reviews/export?status=approved&format=csv",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    const text = await res.text();
    expect(text).toContain("question_text,answer_text,template_match,status,reviewed_at");
    expect(text).toContain('"Do you have SOC 2?"');
    expect(text).toContain('"Template answer"');
  });
});
