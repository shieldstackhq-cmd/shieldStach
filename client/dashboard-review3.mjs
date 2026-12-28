import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
const SCREENSHOT_DIR = '/tmp/screenshots';
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const results = { claims: [], defects: [], pages: [] };

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  
  // Track console errors
  const consoleErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', err => consoleErrors.push(err.message));
  
  // Login
  await page.goto('https://shieldex.dev/login', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  
  await page.fill('input[placeholder*="name@company.com"]', 'test_prop2_1797957800@gmail.com');
  await page.fill('input[placeholder*="••••••••"]', 'TestPass123!');
  
  await Promise.all([
    page.click('button:has-text("Sign in")'),
    page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60000 })
  ]);
  await page.waitForTimeout(3000);
  
  const landedOnDashboard = page.url().includes('/dashboard');
  console.log('Landed on dashboard:', landedOnDashboard);
  
  if (landedOnDashboard) {
    // ---- Dashboard ----
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard.png'), fullPage: false });
    
    // 1. Do this next card first
    const d1 = await page.evaluate(() => {
      const cards = document.querySelectorAll('[class*="card"]');
      return cards.length > 0 && cards[0].textContent.toLowerCase().includes('do this next');
    });
    results.claims.push({ name: 'Do this next card first', pass: d1, screenshot: 'dashboard.png' });
    console.log('Do this next first:', d1);
    
    // 2. Trust Score gauge 0-100
    const d2 = await page.evaluate(() => {
      const gauge = document.querySelector('[role="progressbar"], [class*="gauge"], [class*="score"]');
      if (gauge) {
        const n = gauge.textContent.match(/(\d+)/);
        return n && parseInt(n[1]) >= 0 && parseInt(n[1]) <= 100;
      }
      const canvases = document.querySelectorAll('canvas');
      return canvases.length > 0;
    });
    results.claims.push({ name: 'Trust Score gauge 0-100', pass: d2, screenshot: 'dashboard.png' });
    console.log('Trust Score gauge:', d2);
    
    // 3. Sidebar ShieldX wordmark + 10+ nav icons
    const d3a = await page.evaluate(() => document.body.textContent.toLowerCase().includes('shieldx'));
    const d3b = await page.evaluate(() => {
      const icons = document.querySelectorAll('nav a i, nav button i, .nav-item i');
      return icons.length >= 10;
    });
    results.claims.push({ name: 'Sidebar ShieldX wordmark', pass: d3a, screenshot: 'dashboard.png' });
    results.claims.push({ name: 'Sidebar 10+ nav icons', pass: d3b, screenshot: 'dashboard.png' });
    console.log('Sidebar wordmark:', d3a, '10+ icons:', d3b);
    
    // 4. Top bar tenant name + plan badge
    const d4a = await page.evaluate(() => {
      const h = document.querySelector('header, [class*="top"], [class*="navbar"]');
      return h ? h.textContent.length > 3 : false;
    });
    const d4b = await page.evaluate(() => document.querySelectorAll('[class*="plan"], [class*="free"], [class*="starter"], [class*="growth"], [class*="enterprise"]').length > 0);
    results.claims.push({ name: 'Top bar tenant name', pass: d4a, screenshot: 'dashboard.png' });
    results.claims.push({ name: 'Top bar plan badge', pass: d4b, screenshot: 'dashboard.png' });
    console.log('Top bar tenant:', d4a, 'plan badge:', d4b);
    
    // ---- Billing ----
    await page.goto('https://shieldex.dev/dashboard/billing', { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-billing.png'), fullPage: false });
    
    const d5a = await page.evaluate(() => {
      const cards = document.querySelectorAll('[class*="card"], [class*="plan"], [class*="starter"], [class*="growth"]');
      return cards.length >= 2;
    });
    const d5b = await page.evaluate(() => document.body.textContent.toLowerCase().includes('billing not configured'));
    results.claims.push({ name: 'Billing plan cards or info', pass: d5a || d5b, screenshot: 'dashboard-billing.png' });
    console.log('Billing plan cards:', d5a, 'info card:', d5b);
    
    const upgradeBtn = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find(b => b.textContent.includes('Upgrade'));
      return btn && !btn.disabled;
    });
    results.claims.push({ name: 'Upgrade button visible', pass: upgradeBtn, screenshot: 'dashboard-billing.png' });
    console.log('Upgrade button:', upgradeBtn);
    
    // ---- Scans ----
    await page.goto('https://shieldex.dev/dashboard/scans', { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-scans.png'), fullPage: false });
    
    const d6a = await page.evaluate(() => document.querySelectorAll('table tbody tr').length >= 1);
    const d6b = await page.evaluate(() => document.querySelectorAll('a:contains("View")').length >= 1);
    results.claims.push({ name: 'Scans table has rows', pass: d6a, screenshot: 'dashboard-scans.png' });
    results.claims.push({ name: 'Scans table has View link', pass: d6b, screenshot: 'dashboard-scans.png' });
    console.log('Scans rows:', d6a, 'View links:', d6b);
    
    if (d6b) {
      await page.click('a:contains("View")').first();
      await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'scan-detail.png'), fullPage: false });
      
      const d7a = await page.evaluate(() => document.querySelectorAll('[class*="finding"]').length >= 1);
      const d7b = await page.evaluate(() => document.querySelectorAll('[class*="severity"]').length >= 1);
      const d7c = await page.evaluate(() => document.body.textContent.toLowerCase().includes('a0') || document.body.textContent.toLowerCase().includes('owsap'));
      const d7d = await page.evaluate(() => document.querySelectorAll('[class*="fix"], [class*="suggestion"]').length >= 1);
      results.claims.push({ name: 'Scan detail has findings', pass: d7a, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail severity badges', pass: d7b, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail OWASP category', pass: d7c, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail fix suggestion', pass: d7d, screenshot: 'scan-detail.png' });
      console.log('Scan detail findings:', d7a, 'badges:', d7b, 'OWASP:', d7c, 'fix:', d7d);
      
      // ---- Security ----
      await page.goto('https://shieldex.dev/dashboard/security', { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-security.png'), fullPage: false });
      
      const d8a = await page.evaluate(() => {
        const cards = document.querySelectorAll('[class*="two-factor"], [class*="mfa"], [class*="2fa"]');
        return cards.some(c => c.textContent.toLowerCase().includes('two-factor') || c.textContent.toLowerCase().includes('mfa') || c.textContent.toLowerCase().includes('2fa'));
      });
      const d8b = await page.evaluate(() => {
        const cards = document.querySelectorAll('[class*="session"]');
        return cards.some(c => c.textContent.toLowerCase().includes('active session'));
      });
      results.claims.push({ name: 'Security 2FA card', pass: d8a, screenshot: 'dashboard-security.png' });
      results.claims.push({ name: 'Security Active sessions card', pass: d8b, screenshot: 'dashboard-security.png' });
      console.log('Security 2FA card:', d8a, 'Active sessions:', d8b);
    }
  } else {
    console.log('Did not land on dashboard');
  }
  
  await browser.close();
  
  fs.writeFileSync('/tmp/dashboard-review3-results.json', JSON.stringify(results, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log(`Claims: ${results.claims.length} passed=${results.claims.filter(c=>c.pass).length} failed=${results.claims.filter(c=>!c.pass).length}`);
}

main().catch(console.error);
