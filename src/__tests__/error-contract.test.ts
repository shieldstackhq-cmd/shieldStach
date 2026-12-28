import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { err, internal } from "../lib/errors";

function ctx() {
  let body: any;
  let status = 0;
  const c: any = {
    json: (b: any, s: number) => {
      body = b;
      status = s;
      return new Response(JSON.stringify(b), { status: s });
    },
  };
  return { c, get: () => ({ body, status }) };
}

describe("error contract", () => {
  it("err() returns error + code matching status", async () => {
    const { c, get } = ctx();
    await err(c, 404, "not_found");
    const { body, status } = get();
    expect(status).toBe(404);
    expect(body.error).toBe("not_found");
    expect(body.code).toBe(404);
  });

  it("every route error response object includes a code field", () => {
    const dir = resolve(process.cwd(), "src/routes");
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));
    const missing: string[] = [];
    for (const file of files) {
      const text = readFileSync(resolve(dir, file), "utf8");
      let idx = 0;
      while ((idx = text.indexOf("c.json({", idx)) !== -1) {
        const start = idx + "c.json(".length;
        let depth = 0;
        let inStr: string | null = null;
        let esc = false;
        let end = -1;
        for (let i = start; i < text.length; i++) {
          const ch = text[i];
          if (inStr) {
            if (esc) esc = false;
            else if (ch === "\\") esc = true;
            else if (ch === inStr) inStr = null;
          } else if (ch === '"' || ch === "'" || ch === "`") {
            inStr = ch;
          } else if (ch === "{") {
            depth++;
          } else if (ch === "}") {
            depth--;
            if (depth === 0) {
              end = i;
              break;
            }
          }
        }
        if (end === -1) break;
        const obj = text.slice(start, end + 1);
        if (obj.includes("error:") && !obj.includes("code:")) {
          missing.push(`${file}: c.json error without code -> ${obj.slice(0, 60)}`);
        }
        idx = end + 1;
      }
    }
    expect(missing).toEqual([]);
  });

  it("internal() returns internal_error and never leaks the error message", async () => {
    const { c, get } = ctx();
    await internal(c, new Error("secret-sql-detail-xyz"));
    const { body, status } = get();
    expect(status).toBe(500);
    expect(body.error).toBe("internal_error");
    expect(body.code).toBe(500);
    expect(body.detail).toBeUndefined();
    expect(body.message).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain("secret-sql-detail-xyz");
  });
});
