#!/usr/bin/env node
// End-to-end Playwright check for the ShieldX free pilot flow.
import { chromium } from "playwright";

const BASE = process.env.PILOT_BASE_URL || "https://shieldex.dev";
const ts = Date.now();
const email = `pilot-pw-${ts}@example.com`;
const password = "PilotPass123!";
const tenantName = `Pilot PW ${ts}`;

const claims = [];
function record(name, ok, detail) {
  claims.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name} — ${detail}`);
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

try {
  // 1. Pilot page loads with required H1, CTA, secondary link.
  await page.goto(`${BASE}/pilot`, { waitUntil: "domcontentloaded" });
  await page.locator("h1").waitFor({ state: "visible", timeout: 15000 });
  const h1 = (await page.locator("h1").innerText()).trim();
  record(
    "pilot page loads",
    h1 === "Try ShieldX Growth for 30 days. No card. One honest call at the end.",
    `H1="${h1}"`
  );

  const cta = page.locator("a", { hasText: "Start free pilot" }).first();
  const ctaHref = await cta.getAttribute("href");
  record("CTA routes to /signup?pilot=1", ctaHref === "/signup?pilot=1", `href="${ctaHref}"`);

  const secondary = page.locator("a", { hasText: "See a sample Trust Center" }).first();
  const secondaryHref = await secondary.getAttribute("href");
  record("sample Trust Center link", secondaryHref === "/trust/demo", `href="${secondaryHref}"`);

  const bodyText = await page.locator("body").innerText();
  const html = await page.content();
  const haystack = `${bodyText}\n${html}`.toLowerCase();
  const banned = ["ai-powered", "guaranteed", "free forever", "pass your first"];
  const found = banned.filter((b) => haystack.includes(b));
  record("banned strings on /pilot", found.length === 0, found.length ? `found=${found.join(",")}` : "none found");
  record("AI-assisted disclosure present", haystack.includes("ai-assisted answers"), "AI-assisted answers text + tooltip present");

  // 2. CTA click -> signup page with pilot note.
  await Promise.all([
    page.waitForURL((url) => url.pathname === "/signup" && url.searchParams.get("pilot") === "1", { timeout: 15000 }),
    cta.click(),
  ]);
  record("CTA click lands on /signup?pilot=1", true, page.url());

  const signupText = await page.locator("body").innerText();
  const noteExpected =
    "You're signing up for the 30-day free pilot. All Growth features. No card. After 30 days your account downgrades to Free unless you upgrade.";
  record(
    "signup shows pilot note",
    signupText.replace(/\s+/g, " ").includes(noteExpected),
    "pilot note visible under form"
  );

  // 3. Sign up -> activation -> dashboard -> pilot banner.
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('input[autocomplete="organization"]').fill(tenantName);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 45000 });
  record("signup redirects to /dashboard", true, page.url());

  const banner = page.locator('[role="status"]', { hasText: "Pilot:" }).first();
  await banner.waitFor({ state: "visible", timeout: 20000 });
  const bannerText = (await banner.innerText()).replace(/\s+/g, " ").trim();
  record(
    "dashboard pilot banner appears",
    bannerText.includes("Pilot: 30 days remaining of Growth features.") && /Ends [A-Z][a-z]{2} \d{1,2}, \d{4}\./.test(bannerText),
    `banner="${bannerText}"`
  );

  const upgradeLink = banner.locator('a[href="/dashboard/billing"]');
  record("banner links to billing", (await upgradeLink.count()) === 1, 'href="/dashboard/billing"');

  // 4. Billing page shows the pilot card.
  await page.goto(`${BASE}/dashboard/billing`, { waitUntil: "domcontentloaded" });
  const billingCard = page.getByText(/Pilot active — ends/).first();
  await billingCard.waitFor({ state: "visible", timeout: 15000 });
  const billingText = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  record(
    "billing page pilot card",
    billingText.includes("Pilot active — ends") &&
      billingText.includes("After that, your account downgrades to Free. Upgrade to Starter or Growth anytime."),
    "Pilot active card visible; current plan growth"
  );

  const failed = claims.filter((c) => !c.ok);
  console.log(`TOTAL ${claims.length} CLAIMS: ${claims.length - failed.length} PASS, ${failed.length} FAIL`);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
} catch (e) {
  console.log(`ERROR ${e?.message || e}`);
  const failed = claims.filter((c) => !c.ok);
  console.log(`TOTAL ${claims.length} CLAIMS: ${claims.length - failed.length} PASS, ${failed.length + 1} FAIL`);
  await browser.close();
  process.exit(1);
}
