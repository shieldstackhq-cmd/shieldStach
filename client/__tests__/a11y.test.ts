// @ts-nocheck
import { test, expect, chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { startStaticServer } from "../scripts/static-server.mjs";

const API = process.env.API_BASE || "https://shieldstack-api.shieldstalk.workers.dev";
let server;

test.beforeAll(async () => {
  server = await startStaticServer("out", 4310);
});

test.afterAll(async () => {
  if (server) await server.close();
});

function serious(violations) {
  return violations.filter((v) => v.impact === "critical" || v.impact === "serious");
}

test("public pages a11y", async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const all = [];
  for (const p of ["/", "/pricing", "/trust/demo"]) {
    await page.goto(server.url + p, { waitUntil: "networkidle" });
    const results = await new AxeBuilder({ page }).analyze();
    const bad = serious(results.violations);
    for (const v of bad) {
      all.push({ page: p, id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help });
    }
  }
  await browser.close();
  if (all.length) console.log("PUBLIC A11Y VIOLATIONS:", JSON.stringify(all, null, 2));
  expect(all.length, JSON.stringify(all)).toBe(0);
});

test("authenticated pages a11y", async () => {
  const ts = Date.now();
  const email = `a11y-${ts}@shieldstack.dev`;
  const password = "Test12345!";
  const res = await fetch(`${API}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, tenant_name: `A11yTest-${ts}` }),
  });
  const data = await res.json().catch(() => ({}));
  const token = data?.token;
  if (!token) throw new Error(`signup failed: ${res.status} ${JSON.stringify(data).slice(0, 200)}`);

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript((t) => {
    try { localStorage.setItem("token", t); } catch {}
  }, token);
  const page = await context.newPage();
  const all = [];
  for (const p of ["/dashboard", "/dashboard/scans"]) {
    await page.goto(server.url + p, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const results = await new AxeBuilder({ page }).analyze();
    const bad = serious(results.violations);
    for (const v of bad) {
      all.push({ page: p, id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, sample: v.nodes.slice(0, 4).map((n) => ({ html: n.html, summary: n.failureSummary })) });
    }
  }
  await browser.close();
  if (all.length) console.log("AUTH A11Y VIOLATIONS:", JSON.stringify(all, null, 2));
  expect(all.length, JSON.stringify(all)).toBe(0);
});
