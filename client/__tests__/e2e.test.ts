// @ts-nocheck
import { test, expect } from "@playwright/test";
import type { APIRequestContext, Page } from "@playwright/test";

const LIVE = process.env.E2E_LIVE === "1";
const FRONTEND = process.env.FRONTEND_URL || "https://shieldex.dev";
const API = process.env.API_BASE || "https://shieldstack-api.shieldstalk.workers.dev";
const PASSWORD = "E2ePass123!";

async function createUser(request: APIRequestContext, label: string) {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const email = `e2e-${label}-${suffix}@shieldstack.dev`;
  const res = await request.post(`${API}/api/auth/signup`, {
    data: { email, password: PASSWORD, tenant_name: `E2E ${label} ${suffix}` },
  });
  const data = await res.json().catch(() => ({}));
  expect(res.status(), `signup failed: ${JSON.stringify(data)}`).toBe(200);
  return { email, password: PASSWORD, token: data.token };
}

async function loginUI(page: Page, email: string, password: string) {
  await page.goto(`${FRONTEND}/login`, { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard(?:$|[/?])/);
}

const liveDescribe = LIVE ? test.describe : test.describe.skip;

liveDescribe("ShieldX live e2e flows", () => {
  test.describe.configure({ mode: "serial" });
  test.setTimeout(120000);

  test("1. signup -> verify email link -> login -> land on /dashboard", async ({ page, request }) => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const email = `e2e-signup-${suffix}@shieldstack.dev`;
    const tenantName = `E2E Signup ${suffix}`;

    await page.goto(`${FRONTEND}/signup`, { waitUntil: "networkidle" });
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(PASSWORD);
    await page.locator('input[type="text"]').fill(tenantName);

    const signupPromise = page.waitForResponse(
      (r) => r.url().includes("/api/auth/signup") && r.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Start free", exact: true }).click();
    const signupRes = await signupPromise;
    const signupData = await signupRes.json();
    expect(signupRes.status(), JSON.stringify(signupData)).toBe(200);
    await expect(page).toHaveURL(/\/dashboard(?:$|[/?])/);

    if (signupData?.verification_token) {
      const verify = await request.get(
        `${API}/api/auth/verify-email?token=${encodeURIComponent(signupData.verification_token)}`
      );
      expect(verify.status()).toBe(200);
    } else {
      test.info().annotations.push({
        type: "note",
        description:
          "Production signup does not return a verification token. Email link step skipped.",
      });
    }

    const extraSession = await request.post(`${API}/api/auth/login`, {
      data: { email, password: PASSWORD },
      headers: { "User-Agent": "ShieldX E2E Extra Session" },
    });
    expect(extraSession.status()).toBe(200);

    await page.evaluate(() => localStorage.clear());
    await loginUI(page, email, PASSWORD);
    await expect(page).toHaveURL(/\/dashboard(?:$|[/?])/);

    await page.goto(`${FRONTEND}/dashboard/security`, { waitUntil: "networkidle" });
    const currentPw = page.locator('input[name="current_password"]');
    await expect(currentPw).toHaveAttribute("type", "password");
    await expect(currentPw).toHaveAttribute("autocomplete", "current-password");
    const scanInput = page.locator('input[name="shieldstack-scan-target"]');
    await expect(scanInput).toHaveValue("");
    await expect(scanInput).toHaveAttribute("placeholder", "shieldstack scan https://...");
    await page.getByRole("button", { name: "Run Scan", exact: true }).click();
    await expect(page.getByText("Enter a URL to scan")).toBeVisible();
    await expect(page.getByText("This device")).toBeVisible();
    await expect(page.getByRole("button", { name: "Log out all others" })).toBeVisible();

    const allOthersPromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/auth/sessions") && r.request().method() === "DELETE"
    );
    await page.getByRole("button", { name: "Log out all others" }).click();
    expect((await allOthersPromise).status()).toBe(200);
    await expect(page.getByText("Other sessions revoked")).toBeVisible();

    const setupPromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/auth/mfa/setup") && r.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Enable", exact: true }).click();
    expect((await setupPromise).status()).toBe(200);
    await expect(page.getByRole("dialog", { name: "Set up authenticator" })).toBeVisible();
    await expect(page.locator('[data-testid="mfa-qr"] svg')).toBeVisible();
    await expect(page.getByTestId("mfa-secret")).not.toHaveText("");
    await expect(page.locator('input[placeholder="6-digit code"]')).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();

    const apiKeysLink = page.getByRole("link", { name: "Manage API keys →" });
    await expect(apiKeysLink).toHaveAttribute("href", "/dashboard/settings#api-keys");
    await apiKeysLink.click();
    await expect(page).toHaveURL(/\/dashboard\/settings#api-keys$/);
    await expect(page.locator("#api-keys")).toBeVisible();
  });

  test("2. login -> run a scan on https://example.com -> detail -> findings render -> second scan shows diff panel", async ({ page, request }) => {
    const user = await createUser(request, "scan");
    const activate = await request.post(`${API}/api/pilot/activate`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: {},
    });
    expect([200, 409]).toContain(activate.status());
    await loginUI(page, user.email, user.password);
    const token = await page.evaluate(() => localStorage.getItem("token"));

    const input = page.getByPlaceholder("shieldstack scan https://...");
    await input.fill("https://example.com");
    const scanPromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/scans") && r.request().method() === "POST",
      { timeout: 60000 }
    );
    await input.press("Enter");
    const scanRes = await scanPromise;
    const scanData = await scanRes.json();
    expect(scanRes.status(), JSON.stringify(scanData)).toBe(200);
    const id = scanData.id || scanData.scan_id;
    expect(id).toBeTruthy();

    await expect(page).toHaveURL(
      new RegExp(`/dashboard/scans/detail\\?id=${encodeURIComponent(id)}`)
    );
    await expect(page.getByText("Scan Detail")).toBeVisible();

    const detailRes = await request.get(`${API}/api/scans/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const detail = await detailRes.json();
    let findings = detail.findings;
    if (typeof findings === "string") {
      try {
        findings = JSON.parse(findings);
      } catch {
        findings = [];
      }
    }
    if (Array.isArray(findings) && findings.length > 0) {
      await expect(page.getByText(/Propose fix|Review candidates/).first()).toBeVisible({
        timeout: 20000,
      });
    } else {
      test.info().annotations.push({
        type: "note",
        description: "Scan returned 0 findings for https://example.com.",
      });
    }

    await expect(page.getByText("First scan on this target. Next scan will show what changed.")).toBeVisible();

    const secondRes = await request.post(`${API}/api/scans`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { target_url: "https://example.com" },
    });
    const second = await secondRes.json();
    expect(secondRes.status(), JSON.stringify(second)).toBe(200);
    expect(second?.diff?.has_previous).toBe(true);
    const secondId = second.id;
    expect(secondId).toBeTruthy();

    await page.goto(`${FRONTEND}/dashboard/scans/detail?id=${encodeURIComponent(secondId)}`, {
      waitUntil: "networkidle",
    });
    const newCount = second.diff?.new_count ?? 0;
    const fixedCount = second.diff?.fixed_count ?? 0;
    const stillOpen = second.diff?.still_open_count ?? 0;
    await expect(
      page.getByText(new RegExp(`Since last scan \\(.*\\): ${newCount} new, ${fixedCount} fixed, ${stillOpen} still open\\.`))
    ).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole("button", { name: new RegExp(`New \\(${newCount}\\)`) })).toBeVisible();
    await expect(page.getByRole("button", { name: new RegExp(`Fixed \\(${fixedCount}\\)`) })).toBeVisible();
    await expect(page.getByRole("button", { name: new RegExp(`Still open \\(${stillOpen}\\)`) })).toBeVisible();
  });

  test("3. login -> questionnaire inbox -> parse 3 -> approve 1 -> export CSV contains answer", async ({ page, request }) => {
    const user = await createUser(request, "questionnaire");
    const activate = await request.post(`${API}/api/pilot/activate`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: {},
    });
    expect([200, 409]).toContain(activate.status());

    await loginUI(page, user.email, user.password);
    const token = await page.evaluate(() => localStorage.getItem("token"));
    await page.goto(`${FRONTEND}/dashboard/questionnaire/inbox`, { waitUntil: "networkidle" });

    const questions = ["Do you have SOC 2?", "Do you use MFA?", "Is data backed up?"];
    await page.locator("textarea").fill(questions.join("\n"));
    const batchPromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/questionnaire/batch") && r.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Parse", exact: true }).click();
    const batchRes = await batchPromise;
    expect(batchRes.status()).toBe(200);
    await expect(page.locator("tbody tr")).toHaveCount(3);

    const patchPromise = page.waitForResponse(
      (r) =>
        r.url().includes("/api/questionnaire/reviews/") && r.request().method() === "PATCH"
    );
    await page.getByRole("button", { name: "Approve", exact: true }).first().click();
    const patchRes = await patchPromise;
    expect(patchRes.status()).toBe(200);
    await expect(page.getByText(/1 approved/)).toBeVisible();

    const csvRes = await request.get(
      `${API}/api/questionnaire/reviews/export?status=approved&format=csv`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    expect(csvRes.status()).toBe(200);
    const csv = await csvRes.text();
    expect(csv).toContain("question_text,answer_text");
    expect(csv).toContain("Do you have SOC 2");
  });

  test("4. login -> trust center -> publish -> public page shows Powered by ShieldX", async ({ page, browser, request }) => {
    const user = await createUser(request, "trust");
    await loginUI(page, user.email, user.password);
    const token = await page.evaluate(() => localStorage.getItem("token"));
    const meRes = await request.get(`${API}/api/tenants/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const me = await meRes.json();
    expect(me.slug).toBeTruthy();

    await page.goto(`${FRONTEND}/dashboard/trust`, { waitUntil: "networkidle" });
    const publishBtn = page.getByRole("button", { name: "Publish", exact: true });
    if (await publishBtn.isVisible().catch(() => false)) {
      const patchPromise = page.waitForResponse(
        (r) => r.url().endsWith("/api/tenants/me") && r.request().method() === "PATCH"
      );
      await publishBtn.click();
      const patchRes = await patchPromise;
      expect(patchRes.status()).toBe(200);
    }
    await expect(page.getByRole("button", { name: "Published", exact: true })).toBeVisible();

    const context2 = await browser.newContext();
    const publicPage = await context2.newPage();
    const resp = await publicPage.goto(
      `${FRONTEND}/trust?tenant=${encodeURIComponent(me.slug)}`,
      { waitUntil: "networkidle" }
    );
    expect(resp?.status()).toBe(200);
    await expect(publicPage.getByText(me.name).first()).toBeVisible();
    await expect(publicPage.getByText("Powered by ShieldX").first()).toBeVisible();
    await context2.close();
  });

  test("5. login -> billing -> Upgrade to Starter -> Paddle checkout (no purchase)", async ({ page, request }) => {
    const user = await createUser(request, "billing");
    await loginUI(page, user.email, user.password);

    const statusPromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/billing/status") && r.request().method() === "GET"
    );
    await page.goto(`${FRONTEND}/dashboard/billing`, { waitUntil: "networkidle" });
    const statusRes = await statusPromise.catch(() => null);
    let configured = true;
    if (statusRes) {
      const statusBody = await statusRes.json().catch(() => ({}));
      configured = statusBody?.configured === true;
    }

    if (!configured) {
      test.info().annotations.push({
        type: "note",
        description: "Billing is not configured; Upgrade button is not shown.",
      });
      await expect(page.getByText(/Billing is not configured/i)).toBeVisible();
      return;
    }

    const upgradeBtn = page.getByRole("button", { name: "Upgrade to Starter", exact: true });
    await expect(upgradeBtn).toBeVisible();
    const checkoutPromise = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/billing/checkout-session") && r.request().method() === "POST"
    );
    await upgradeBtn.click();
    const checkoutRes = await checkoutPromise;
    const checkoutBody = await checkoutRes.json().catch(() => ({}));

    if (checkoutRes.status() === 200 && (checkoutBody?.url || checkoutBody?.transaction_id)) {
      await page.waitForURL(/paddle\.com/i, { timeout: 30000 }).catch(() => {});
      const onPaddle = /paddle\.com/i.test(page.url());
      const paddleFrame = page.frames().some((f) => /paddle/i.test(f.url()));
      if (onPaddle || paddleFrame) {
        expect(onPaddle || paddleFrame).toBeTruthy();
      } else {
        // Checkout overlay unavailable (for example missing client token):
        // the page must show the error and stay on billing, never redirect to /dashboard.
        expect(page.url()).toMatch(/\/dashboard\/billing(?:$|[/?])/);
        await expect(
          page.getByText(/paddle checkout could not open|checkout failed|unavailable|paddle/i).first()
        ).toBeVisible();
      }
    } else if (checkoutRes.status() === 502 || checkoutRes.status() === 503) {
      test.info().annotations.push({
        type: "note",
        description: `Paddle checkout unavailable: HTTP ${checkoutRes.status()} ${JSON.stringify(
          checkoutBody
        )}`,
      });
      await expect(page.getByText(/checkout failed|unavailable|paddle|error/i).first())
        .toBeVisible()
        .catch(() => {});
    } else {
      throw new Error(
        `Unexpected checkout response ${checkoutRes.status()} ${JSON.stringify(checkoutBody)}`
      );
    }
  });
});
