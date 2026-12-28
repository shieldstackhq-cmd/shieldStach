import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
const SCREENSHOT_DIR = '/tmp/screenshots';
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const results = { claims: [], defects: [], pages: [] };

async function setupBrowser() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  return { browser, context, page };
}

async function main() {
  // Login flow
  console.log('=== Opening login page ===');
  const { browser, context, page } = await setupBrowser();
  
  // Track console errors
  const consoleErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', err => consoleErrors.push(err.message));
  
  await page.goto('https://shieldex.dev/login', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  
  console.log('Login page loaded, errors:', consoleErrors.length);
  
  // Fill email (use placeholder selector)
  await page.fill('input[placeholder*="name@company.com"]', 'test_prop2_1797957800@gmail.com');
  await page.fill('input[placeholder*="••••••••"]', 'TestPass123!');
  
  // Click Sign in
  await Promise.all([
    page.click('button:has-text("Sign in")'),
    page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60000 })
  ]);
  await page.waitForTimeout(3000);
  
  // Check if we landed on dashboard
  const currentUrl = page.url();
  console.log('After login URL:', currentUrl);
  const landedOnDashboard = currentUrl.includes('/dashboard');
  console.log('Landed on dashboard:', landedOnDashboard);
  
  if (landedOnDashboard) {
    // Dashboard claims
    // Screenshot dashboard
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard.png'), fullPage: false });
    
    // Claim 1: Do this next card is first card
    const doThisNextIsFirst = await page.evaluate(() => {
      const cards = document.querySelectorAll('[class*="card"]');
      return cards.length > 0 && cards[0].textContent.toLowerCase().includes('do this next');
    });
    results.claims.push({ name: 'Do this next card is first card', pass: doThisNextIsFirst, screenshot: 'dashboard.png' });
    console.log('Do this next card first:', doThisNextIsFirst);
    
    // Claim 2: Trust Score gauge shows 0-100
    const trustGauge = await page.evaluate(() => {
      const gauge = document.querySelector('[role="progressbar"], [class*="gauge"], [class*="score"]');
      if (gauge) {
        const n = gauge.textContent.match(/(\d+)/);
        return n && parseInt(n[1]) >= 0 && parseInt(n[1]) <= 100;
      }
      // Also check for canvas or svg gauge
      const canvases = document.querySelectorAll('canvas');
      if (canvases.length > 0) return true;
      return false;
    });
    results.claims.push({ name: 'Trust Score gauge shows 0-100', pass: trustGauge, screenshot: 'dashboard.png' });
    console.log('Trust Score gauge:', trustGauge);
    
    // Claim 3: Sidebar shows ShieldX wordmark and 10+ nav items with icons
    const sidebarHasWordmark = await page.evaluate(() => {
      return document.body.textContent.toLowerCase().includes('shieldx');
    });
    const navLinks = document.querySelectorAll('nav a, nav button');
    const icons = document.querySelectorAll('nav a i, nav button i, .nav-item i');
    const has10Icons = icons.length >= 10;
    results.claims.push({ name: 'Sidebar has ShieldX wordmark', pass: sidebarHasWordmark, screenshot: 'dashboard.png' });
    results.claims.push({ name: 'Sidebar has 10+ nav items with icons', pass: has10Icons, screenshot: 'dashboard.png' });
    console.log('Sidebar wordmark:', sidebarHasWordmark);
    console.log('Sidebar 10+ nav icons:', has10Icons);
    
    // Claim 4: Top bar shows tenant name and plan badge
    const header = document.querySelector('header, [class*="top"], [class*="navbar"]');
    const topBarHasTenant = header ? header.textContent.length > 3 : false;
    const planBadges = document.querySelectorAll('[class*="plan"], [class*="free"], [class*="starter"], [class*="growth"], [class*="enterprise"]');
    const planBadge = planBadges.length > 0;
    results.claims.push({ name: 'Top bar shows tenant name', pass: topBarHasTenant, screenshot: 'dashboard.png' });
    results.claims.push({ name: 'Top bar shows plan badge', pass: planBadge, screenshot: 'dashboard.png' });
    console.log('Top bar tenant:', topBarHasTenant);
    console.log('Top bar plan badge:', planBadge);
    
    // Navigate to billing
    await page.goto('https://shieldex.dev/dashboard/billing', { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-billing.png'), fullPage: false });
    console.log('Billing page loaded');
    
    // Billing claims
    const billingCards = document.querySelectorAll('[class*="card"], [class*="plan"], [class*="starter"], [class*="growth"]');
    const billingHasPlanCards = billingCards.length >= 2;
    const billingHasInfo = document.body.textContent.toLowerCase().includes('billing not configured');
    results.claims.push({ name: 'Billing shows plan cards or info card', pass: billingHasPlanCards || billingHasInfo, screenshot: 'dashboard-billing.png' });
    console.log('Billing plan cards/info:', billingHasPlanCards, billingHasInfo);
    
    // Upgrade button
    const upgradeBtn = document.querySelector('button:has-text("Upgrade")');
    const upgradeVisible = upgradeBtn && !upgradeBtn.classList.contains('hidden');
    results.claims.push({ name: 'Upgrade button visible', pass: upgradeVisible, screenshot: 'dashboard-billing.png' });
    console.log('Upgrade button visible:', upgradeVisible);
    
    // Navigate to scans
    await page.goto('https://shieldex.dev/dashboard/scans', { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-scans.png'), fullPage: false });
    console.log('Scans page loaded');
    
    // Scans claims: table has at least one row with View link
    const rows = document.querySelectorAll('table tbody tr');
    const scansTableHasRow = rows.length >= 1;
    const viewLinks = document.querySelectorAll('a:contains("View")');
    const hasViewLink = viewLinks.length >= 1;
    results.claims.push({ name: 'Scans table has at least one row', pass: scansTableHasRow, screenshot: 'dashboard-scans.png' });
    results.claims.push({ name: 'Scans table has View link', pass: hasViewLink, screenshot: 'dashboard-scans.png' });
    console.log('Scans table rows:', scansTableHasRow);
    console.log('Scans table View links:', hasViewLink);
    
    // Click View link
    if (hasViewLink) {
      await page.click('a:contains("View")').first();
      await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'scan-detail.png'), fullPage: false });
      console.log('Navigated to scan detail');
      
      // Scan detail claims
      const findingRows = document.querySelectorAll('[class*="finding"]');
      const hasFindings = findingRows.length >= 1;
      const severityBadges = document.querySelectorAll('[class*="severity"]');
      const hasSeverityBadge = severityBadges.length >= 1;
      const owp = document.body.textContent.toLowerCase().includes('a0') || document.body.textContent.toLowerCase().includes('owsap');
      const fixSuggs = document.querySelectorAll('[class*="fix"], [class*="suggestion"]');
      const hasFixSuggestion = fixSuggs.length >= 1;
      results.claims.push({ name: 'Scan detail shows findings', pass: hasFindings, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail has severity badges', pass: hasSeverityBadge, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail has OWASP category', pass: owp, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail has fix suggestion', pass: hasFixSuggestion, screenshot: 'scan-detail.png' });
      console.log('Scan detail findings:', hasFindings);
      console.log('Scan detail severity badges:', hasSeverityBadge);
      console.log('Scan detail OWASP:', owp);
      console.log('Scan detail fix suggestion:', hasFixSuggestion);
      
      // Navigate to security
      await page.goto('https://shieldex.dev/dashboard/security', { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-security.png'), fullPage: false });
      console.log('Security page loaded');
      
      // Security claims
      const twoFactorCards = document.querySelectorAll('[class*="two-factor"], [class*="mfa"], [class*="2fa"]');
      const has2faCard = twoFactorCards.some(c => c.textContent.toLowerCase().includes('two-factor') || c.textContent.toLowerCase().includes('mfa') || c.textContent.toLowerCase().includes('2fa'));
      const activeSessionCards = document.querySelectorAll('[class*="session"]');
      const hasActiveSessionsCard = activeSessionCards.some(c => c.textContent.toLowerCase().includes('active session'));
      results.claims.push({ name: 'Security has 2FA card', pass: has2faCard, screenshot: 'dashboard-security.png' });
      results.claims.push({ name: 'Security has Active sessions card', pass: hasActiveSessionsCard, screenshot: 'dashboard-security.png' });
      console.log('Security 2FA card:', has2faCard);
      console.log('Security Active sessions card:', hasActiveSessionsCard);
    }
  } else {
    console.log('Did not land on dashboard after login -', currentUrl);
  }
  
  await browser.close();
  
  // Write results
  const output = {
    claims: results.claims,
    pages: results.pages
  };
  fs.writeFileSync('/tmp/dashboard-review2-results.json', JSON.stringify(output, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log(`Claims tested: ${results.claims.length}`);
  console.log(`Claims passed: ${results.claims.filter(c => c.pass).length}`);
  console.log(`Claims failed: ${results.claims.filter(c => !c.pass).length}`);
}

main().catch(console.error);
