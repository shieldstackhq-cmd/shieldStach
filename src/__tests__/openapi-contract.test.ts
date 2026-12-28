import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import app from "../index";

const spec = JSON.parse(
  readFileSync(resolve(process.cwd(), "client/public/openapi.json"), "utf8")
) as {
  paths: Record<string, Record<string, any>>;
};

const registered = new Set(
  (app.routes as { method: string; path: string }[]).map(
    (r) => `${r.method.toUpperCase()} ${r.path}`
  )
);

describe("openapi contract", () => {
  it("every spec path+method is a registered route", () => {
    const missing: string[] = [];
    for (const [path, methods] of Object.entries(spec.paths)) {
      for (const method of Object.keys(methods)) {
        const key = `${method.toUpperCase()} ${path}`;
        if (!registered.has(key)) missing.push(key);
      }
    }
    expect(missing).toEqual([]);
  });

  it("spec covers the required route families", () => {
    const paths = Object.keys(spec.paths);
    for (const prefix of [
      "/api/auth/",
      "/api/scans",
      "/api/questionnaire/",
      "/api/compliance/",
      "/api/trust/",
      "/api/billing/",
      "/api/tenants/",
    ]) {
      expect(paths.some((p) => p.startsWith(prefix))).toBe(true);
    }
  });

  it("declared error responses include a numeric code", () => {
    const bad: string[] = [];
    for (const [path, methods] of Object.entries(spec.paths)) {
      for (const [method, op] of Object.entries(methods)) {
        const responses = (op as any)?.responses || {};
        for (const [status, resp] of Object.entries(responses)) {
          const schema = (resp as any)?.content?.["application/json"]?.schema;
          const props = schema?.properties || {};
          if (
            ["400", "401", "403", "404", "429", "500"].includes(status) &&
            !(props.error && props.code)
          ) {
            bad.push(`${method.toUpperCase()} ${path} ${status}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
