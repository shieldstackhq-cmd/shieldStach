#!/usr/bin/env node
// End-to-end smoke test against the deployed Worker.
// Environment:
//   API_BASE (default https://shieldstack-api.shieldstalk.workers.dev)
//   FRONTEND_URL (default https://f8af7e5c.shieldex-client.pages.dev)
//   SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD (optional; enables admin checks)

const API = process.env.API_BASE || "https://shieldstack-api.shieldstalk.workers.dev";
const FRONTEND = process.env.FRONTEND_URL || "https://f8af7e5c.shieldex-client.pages.dev";

let failures = 0;
function pass(name, extra = "") {
  console.log(`PASS ${name}${extra ? " — " + extra : ""}`);
}
function fail(name, extra = "") {
  failures++;
  console.log(`FAIL ${name}${extra ? " — " + extra : ""}`);
}

async function jsonFetch(url, opts = {}) {
  const res = await fetch(url, opts);
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { res, body };
}

async function main() {
  const ts = Date.now();
  const email = `smoke${ts}@example.com`;
  const password = "SmokePass123!";

  // 1. Signup
  const signup = await jsonFetch(`${API}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, tenant_name: `Smoke ${ts}` }),
  });
  const token = signup.body?.token;
  if (signup.res.status === 200 && token) pass("signup");
  else fail("signup", `status=${signup.res.status} body=${JSON.stringify(signup.body)}`);

  // 2. Login
  const login = await jsonFetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const authToken = login.body?.token || token;
  if (login.res.status === 200 && authToken) pass("login");
  else fail("login", `status=${login.res.status}`);

  const auth = { Authorization: `Bearer ${authToken}` };

  // 3. Scan create + detail
  const createScan = await jsonFetch(`${API}/api/scans`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ target_url: "https://example.com" }),
  });
  const scanId = createScan.body?.id;
  if (createScan.res.status === 200 && scanId) {
    pass("scan create", `id=${scanId}`);
    const detail = await jsonFetch(`${API}/api/scans/${scanId}`, { headers: auth });
    const findings = detail.body?.findings;
    const isArray = Array.isArray(findings) || typeof findings === "string";
    if (detail.res.status === 200 && isArray) {
      pass("scan detail", `status=${detail.body?.status} findings=${Array.isArray(findings) ? findings.length : "json-string"}`);
    } else {
      fail("scan detail", `status=${detail.res.status}`);
    }
  } else {
    fail("scan create", `status=${createScan.res.status} body=${JSON.stringify(createScan.body)}`);
  }

  // 4. Questionnaire answer
  const answer = await jsonFetch(`${API}/api/questionnaire/answer`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ question_text: "Do you have SOC 2?", framework: "soc2" }),
  });
  if (answer.res.status === 200 && answer.body?.answer_text) pass("questionnaire answer", `confidence=${answer.body?.confidence_score}`);
  else fail("questionnaire answer", `status=${answer.res.status}`);

  // 5. Compliance tasks
  const tasks = await jsonFetch(`${API}/api/compliance/tasks?framework=soc2`, { headers: auth });
  if (tasks.res.status === 200) pass("compliance tasks");
  else fail("compliance tasks", `status=${tasks.res.status}`);

  // 6. Trust score (POST /api/trust/score)
  const score = await jsonFetch(`${API}/api/trust/score`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  if (score.res.status === 200 && score.body && "overall" in score.body) pass("trust score", `overall=${score.body.overall}`);
  else fail("trust score", `status=${score.res.status}`);

  // 7. Billing status
  const billing = await jsonFetch(`${API}/api/billing/status`, { headers: auth });
  if (billing.res.status === 200 && billing.body?.configured === true) pass("billing status", "configured=true");
  else fail("billing status", `status=${billing.res.status} configured=${billing.body?.configured}`);

  // 8. Trust demo (frontend)
  try {
    const front = await fetch(`${FRONTEND}/trust/demo`);
    if (front.status === 200) pass("trust demo page");
    else fail("trust demo page", `status=${front.status}`);
  } catch (e) {
    fail("trust demo page", String(e?.message || e));
  }

  // 9. Superadmin checks (token or credentials)
  const saTokenEnv = process.env.SUPERADMIN_TOKEN;
  const saEmail = process.env.SUPERADMIN_EMAIL;
  const saPassword = process.env.SUPERADMIN_PASSWORD;
  if (saTokenEnv) {
    const saAuth = { Authorization: `Bearer ${saTokenEnv}` };
    for (const [name, path] of [
      ["admin overview", "/api/admin/overview"],
      ["admin tenants", "/api/admin/tenants"],
      ["admin support-queue", "/api/admin/support-queue"],
    ]) {
      const r = await jsonFetch(`${API}${path}`, { headers: saAuth });
      if (r.res.status === 200) pass(name);
      else fail(name, `status=${r.res.status}`);
    }
  } else if (saEmail && saPassword) {
    const saLogin = await jsonFetch(`${API}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: saEmail, password: saPassword }),
    });
    const saToken = saLogin.body?.token;
    if (saLogin.res.status === 200 && saToken) {
      pass("superadmin login");
      const saAuth = { Authorization: `Bearer ${saToken}` };
      for (const [name, path] of [
        ["admin overview", "/api/admin/overview"],
        ["admin tenants", "/api/admin/tenants"],
        ["admin support-queue", "/api/admin/support-queue"],
      ]) {
        const r = await jsonFetch(`${API}${path}`, { headers: saAuth });
        if (r.res.status === 200) pass(name);
        else fail(name, `status=${r.res.status}`);
      }
    } else {
      fail("superadmin login", `status=${saLogin.res.status}`);
    }
  } else {
    console.log("SKIP superadmin checks — set SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD to enable");
  }

  console.log(failures === 0 ? "SMOKE RESULT: PASS" : `SMOKE RESULT: FAIL (${failures})`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("SMOKE ERROR", e);
  process.exit(1);
});
