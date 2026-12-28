#!/usr/bin/env node
// Route snapshot harness: curls auth + trust (+ optional admin) routes and records status + body excerpt.
import fs from "node:fs";

const API = process.env.API_BASE || "https://shieldstack-api.shieldstalk.workers.dev";
const label = process.argv[2] || "before";
const saToken = process.env.SUPERADMIN_TOKEN || "";

function redact(s) {
  return s
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "<email>")
    .replace(/eyJ[a-zA-Z0-9._-]+/g, "<token>")
    .replace(/"token"\s*:\s*"[^"]+"/g, '"token":"<token>"')
    .replace(/"refresh_token"\s*:\s*"[^"]+"/g, '"refresh_token":"<token>"')
    .replace(/"verification_token"\s*:\s*"[^"]+"/g, '"verification_token":"<token>"');
}

async function call(method, path, opts = {}) {
  const { token, body } = opts;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    return { method, path, status: 0, body_excerpt: String(e?.message || e) };
  }
  let text = "";
  try {
    text = await res.text();
  } catch {
    text = "";
  }
  return { method, path, status: res.status, body_excerpt: redact(text).slice(0, 200) };
}

async function main() {
  const ts = Date.now();
  const email = `snapshot-${ts}@shieldstack.dev`;
  const password = "Test12345!";
  let signupRes = await call("POST", "/api/auth/signup", {
    body: { email, password, tenant_name: `SnapshotTest-${ts}` },
  });
  if (signupRes.status === 409) {
    await call("POST", "/api/auth/login", { body: { email, password } });
  }
  const loginRes = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const loginBody = await loginRes.json().catch(() => ({}));
  const token = loginBody?.token || "";

  const routes = [];
  routes.push(await call("POST", "/api/auth/signup", { body: { email: "bad" } }));
  routes.push(await call("POST", "/api/auth/login", { body: { email, password: "wrong-password" } }));
  routes.push({ method: "POST", path: "/api/auth/login", status: loginRes.status, body_excerpt: `token_present=${!!token}` });
  routes.push(await call("GET", "/api/auth/me", { token }));
  routes.push(await call("GET", "/api/auth/sessions", { token }));
  routes.push(await call("GET", "/api/auth/mfa/status", { token }));
  routes.push(await call("POST", "/api/auth/resend-verification", { token }));
  routes.push(await call("POST", "/api/auth/forgot-password", { body: { email } }));
  routes.push(await call("POST", "/api/auth/refresh", { body: { refresh_token: "invalid" } }));
  routes.push(await call("DELETE", "/api/auth/sessions", { token }));
  routes.push(await call("POST", "/api/trust/score", { token, body: {} }));
  routes.push(await call("GET", "/api/trust/graph", { token }));
  routes.push(await call("GET", "/api/trust/graph/impact?finding_id=does-not-exist", { token }));
  routes.push(await call("GET", "/api/trust/graph/timeline", { token }));
  routes.push(await call("GET", "/api/trust/events?limit=5", { token }));
  routes.push(await call("GET", "/api/trust/public/does-not-exist"));
  routes.push(await call("GET", "/api/trust/public/does-not-exist/status"));
  routes.push(await call("GET", "/api/trust/public/directory"));
  routes.push(await call("GET", "/api/trust/badge/does-not-exist"));
  routes.push(await call("GET", "/api/trust/deflects?days=30", { token }));

  if (saToken) {
    for (const p of [
      "/api/admin/overview",
      "/api/admin/tenants",
      "/api/admin/users",
      "/api/admin/support-queue",
      "/api/admin/audit",
      "/api/admin/health",
    ]) {
      routes.push(await call("GET", p, { token: saToken }));
    }
  }

  const payload = routes.map((r) => ({ ...r, timestamp: new Date().toISOString() }));
  const outPath = `/tmp/route-snapshot-${label}.json`;
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2));

  const c2 = payload.filter((r) => r.status >= 200 && r.status < 300).length;
  const c4 = payload.filter((r) => r.status >= 400 && r.status < 500).length;
  const c5 = payload.filter((r) => r.status >= 500).length;
  console.log(`Snapshot ${label}: ${payload.length} routes captured -> ${outPath}`);
  console.log(`2xx=${c2} 4xx=${c4} 5xx=${c5}`);
  for (const r of payload) {
    console.log(`  ${r.status} ${r.method} ${r.path}`);
  }
}

main().catch((e) => {
  console.error("SNAPSHOT ERROR", e);
  process.exit(1);
});
