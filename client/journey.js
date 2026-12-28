const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = '/tmp/journey-screenshots';
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

let screenshotCount = 0;
async function screenshot(page, name) {
  screenshotCount++;
  const filename = `${String(screenshotCount).padStart(2, '0')}-${name}.png`;
  const filepath = path.join(SCREENSHOT_DIR, filename);
  await page.screenshot({ path: filepath, fullPage: false });
  console.log(`SCREENSHOT: ${filepath}`);
  return filepath;
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const domErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
      console.log('CONSOLE ERROR:', msg.text());
    }
  });
  page.on('pageerror', err => {
    domErrors.push(err.message);
    console.log('DOM ERROR:', err.message);
  });

  const timestamp = Date.now();
  const email = `testjourney${timestamp}@gmail.com`;
  const password = 'JourneyTest12345!';
  const tenantName = 'Journey Test ' + timestamp;

  // STEP 1: Landing page
  console.log("=== STEP 1: LANDING PAGE (logged out) ===");
  await page.goto('https://shieldex.dev/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await screenshot(page, 'landing-1440');

  const fontSerif = await page.evaluate(() => document.fonts.check('16px "Instrument Serif"'));
  const fontInter = await page.evaluate(() => document.fonts.check('16px "Inter"'));
  console.log(`Step 1 - Fonts: Serif=${fontSerif}, Inter=${fontInter}`);

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const innerWidth = await page.evaluate(() => window.innerWidth);
  console.log(`Step 1 - Horizontal scroll: ${scrollWidth > innerWidth ? 'YES' : 'NO'}`);

  const nav = await page.$('nav');
  console.log(`Step 1 - Nav exists: ${!!nav}`);

  const h1 = await page.$('h1');
  console.log(`Step 1 - Hero H1 visible: ${h1 ? await h1.isVisible() : false}`);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(1000);
  await screenshot(page, 'landing-375');
  await page.setViewportSize({ width: 1440, height: 900 });

  console.log(`Step 1 - Console errors: ${consoleErrors.length}`);

  // STEP 2: Sign up via API
  console.log("\n=== STEP 2: SIGN UP ===");
  const signupResponse = await fetch('https://shieldstack-api.shieldstalk.workers.dev/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, tenant_name: tenantName })
  });
  const signupRes = await signupResponse.json();
  console.log(`Step 2 - Signup status: ${JSON.stringify(signupRes).substring(0, 300)}`);

  // Set token in localStorage
  await page.goto('https://shieldex.dev/login', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await page.evaluate((token, refreshToken) => {
    localStorage.setItem('token', token);
    if (refreshToken) localStorage.setItem('refresh_token', refreshToken);
  }, signupRes.token, signupRes.refresh_token);
  console.log('Step 2 - Token set in localStorage');

  // Go to dashboard
  await page.goto('https://shieldex.dev/dashboard', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await screenshot(page, 'dashboard-after-signup');

  // STEP 3: Check yellow banner
  console.log("\n=== STEP 3: CHECK VERIFICATION BANNER ===");
  const dashText = await page.textContent('body');
  const hasBanner = dashText && dashText.includes('Your email is not verified yet');
  console.log(`Step 3 - Yellow verification banner: ${hasBanner}`);

  // STEP 4: Dashboard overview
  console.log("\n=== STEP 4: DASHBOARD OVERVIEW ===");
  await page.waitForTimeout(2000);
  await screenshot(page, 'dashboard-overview');

  const fullDashboardBtn = await page.$('button:has-text("Show full dashboard")');
  console.log(`Step 4 - Show full dashboard button: ${!!fullDashboardBtn}`);
  if (fullDashboardBtn) {
    await fullDashboardBtn.click();
    await page.waitForTimeout(2000);
    await screenshot(page, 'dashboard-full');
  }

  // STEP 5: Run a scan
  console.log("\n=== STEP 5: RUN A SCAN ===");
  await page.waitForTimeout(3000);
  await screenshot(page, 'scans-page');

  const urlInput = await page.$('input[type="url"]');
  if (urlInput) {
    await urlInput.fill('https://demo.owasp-juice.shop');
    await page.waitForTimeout(500);
    const submitBtn = await page.$('button[type="submit"]');
    if (submitBtn) {
      await submitBtn.click();
      await page.waitForTimeout(15000);
      await screenshot(page, 'scan-in-progress');
    }
  }

  // STEP 10: Vendors + AI
  console.log("\n=== STEP 10: VENDOR RISK + AI INVENTORY ===");
  await page.goto('https://shieldex.dev/dashboard/vendors', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await screenshot(page, 'vendors-page');

  await page.goto('https://shieldex.dev/dashboard/ai', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await screenshot(page, 'ai-inventory-page');

  // STEP 14: Settings
  console.log("\n=== STEP 14: SETTINGS ===");
  await page.goto('https://shieldex.dev/dashboard/settings', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await screenshot(page, 'settings-page');

  // STEP 15: Log out
  console.log("\n=== STEP 15: LOG OUT ===");
  const logoutBtn = await page.$('button:has-text("Log out"), button:has-text("Logout")');
  if (logoutBtn) {
    await logoutBtn.click();
    await page.waitForTimeout(3000);
    await screenshot(page, 'after-logout');
  }
  await page.goto('https://shieldex.dev/dashboard', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await screenshot(page, 'dashboard-after-logout');
  console.log(`Step 15 - Dashboard redirects to login: ${page.url().includes('/login')}`);

  await browser.close();
  console.log(`\n=== JOURNEY COMPLETE ===`);
  console.log(`Total screenshots: ${screenshotCount}`);
  console.log(`Console errors: ${consoleErrors.length} (${consoleErrors.join('; ')})`);
  console.log(`DOM errors: ${domErrors.length} (${domErrors.join('; ')})`);
}

run().catch(err => {
  console.error("JOURNEY FAILED:", err.message);
  process.exit(1);
});