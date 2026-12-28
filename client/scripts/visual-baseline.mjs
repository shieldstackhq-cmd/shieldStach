import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { startStaticServer } from "./static-server.mjs";

const API = process.env.API_BASE || "https://shieldstack-api.shieldstalk.workers.dev";
const outDir = "visual-baseline";
fs.mkdirSync(outDir, { recursive: true });

async function getToken() {
  if (process.env.SUPERADMIN_TOKEN) return process.env.SUPERADMIN_TOKEN;
  const ts = Date.now();
  const res = await fetch(`${API}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: `visual-${ts}@shieldstack.dev`,
      password: "Test12345!",
      tenant_name: `VisualTest-${ts}`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return data?.token || "";
}

const server = await startStaticServer("out", 4311);
const token = await getToken();
const browser = await chromium.launch();

const targets = ["/", "/pricing", "/trust/demo", "/dashboard", "/admin"];
for (const route of targets) {
  const slug = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");
  for (const [w, h, suffix] of [[1440, 900, "1440"], [375, 812, "375"]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    if (token) {
      await context.addInitScript((t) => {
        try { localStorage.setItem("token", t); } catch {}
      }, token);
    }
    const page = await context.newPage();
    await page.goto(server.url + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const file = path.join(outDir, `${slug}-${suffix}.png`);
    await page.screenshot({ path: file, fullPage: false });
    console.log("saved", file);
    await context.close();
  }
}
await browser.close();
await server.close();
console.log(`visual baseline done: ${targets.length} routes x 2 viewports`);
