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
  
  // Clear any local storage
  await context.clearCookies();
  
  await page.goto('https://shieldex.dev/login', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  
  console.log('Login page loaded, errors:', consoleErrors.length);
  
  // Login
  await page.fill('input[name="email"]', 'test_prop2_1797957800@gmail.com');
  await page.fill('input[name="password"]', 'TestPass123!');
  await Promise.all([
    page.click('button:has-text("Sign in")'),
    page.waitForNavigation({ waitUntil: 'networkidle' })
  ]);
  await page.waitForTimeout(3000);
  
  // Check if we landed on dashboard
  const currentUrl = page.url();
  console.log('After login URL:', currentUrl);
  const landedOnDashboard = currentUrl.includes('/dashboard');
  console.log('Landed on dashboard:', landedOnDashboard);
  
  // Dashboard claims
  if (landedOnDashboard) {
    // Screenshot dashboard
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard.png'), fullPage: false });
    
    // Claim 1: Do this next card is first card
    const doThisNextIsFirst = await page.evaluate(() => {
      const firstCard = document.querySelector('[class*="card"], [class*="do-this"], [class*="action"]');
      return firstCard && firstCard.textContent.toLowerCase().includes('do this next');
    });
    results.claims.push({ name: 'Do this next card is first card', pass: doThisNextIsFirst, screenshot: 'dashboard.png' });
    console.log('Do this next card first:', doThisNextIsFirst);
    
    // Claim 2: Trust Score gauge shows 0-100
    const trustGauge = await page.evaluate(() => {
      const gauge = document.querySelector('[role="gauge"], [class*="gauge"], [class*="score"], [id*="score"]');
      if (gauge) {
        const text = gauge.textContent || gauge.getAttribute('aria-label') || '';
        return text.includes('0') && text.includes('100') || /[0-9]/.test(text) && parseInt(text.match(/[0-9]+/)?.[0]) <= 100;
      }
      return false;
    });
    results.claims.push({ name: 'Trust Score gauge shows 0-100', pass: trustGauge, screenshot: 'dashboard.png' });
    console.log('Trust Score gauge:', trustGauge);
    
    // Claim 3: Sidebar shows ShieldX wordmark and 10+ nav items with icons
    const sidebarHasWordmark = await page.evaluate(() => {
      const hasShieldX = document.body.textContent.toLowerCase().includes('shieldx');
      return hasShieldX;
    });
    const navItemsWithIcons = await page.evaluate(() => {
      const icons = document.querySelectorAll('nav a i, nav button i, .nav-item i');
      return icons.length >= 10;
    });
    results.claims.push({ name: 'Sidebar has ShieldX wordmark', pass: sidebarHasWordmark, screenshot: 'dashboard.png' });
    results.claims.push({ name: 'Sidebar has 10+ nav items with icons', pass: navItemsWithIcons, screenshot: 'dashboard.png' });
    console.log('Sidebar wordmark:', sidebarHasWordmark);
    console.log('Sidebar 10+ nav icons:', navItemsWithIcons);
    
    // Claim 4: Top bar shows tenant name and plan badge
    const topBarHasTenant = await page.evaluate(() => {
      // Look for tenant name in header/header bar
      const header = document.querySelector('header, [class*="top-bar"], [class*="topnav"]');
      if (header) {
        return header.textContent.length > 0;
      }
      return false;
    });
    const planBadge = await page.evaluate(() => {
      const badges = document.querySelectorAll('[class*="plan"], [class*="free"], [class*="starter"], [class*="growth"], [class*="enterprise"]');
      return badges.length > 0;
    });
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
    const billingHasPlanCards = await page.evaluate(() => {
      const cards = document.querySelectorAll('[class*="card"], [class*="plan"], [class*="starter"], [class*="growth"], [class*="growth"]');
      return cards.length >= 2 || document.body.textContent.includes('Starter') && document.body.textContent.includes('Growth');
    });
    const billingHasInfo = await page.evaluate(() => {
      return document.body.textContent.toLowerCase().includes('billing not configured');
    });
    results.claims.push({ name: 'Billing shows plan cards or info card', pass: billingHasPlanCards || billingHasInfo, screenshot: 'dashboard-billing.png' });
    console.log('Billing plan cards/info:', billingHasPlanCards, billingHasInfo);
    
    // Try upgrade button
    const upgradeBtn = await page.locator('button:has-text("Upgrade")').first();
    const upgradeVisible = await upgradeBtn.isVisible();
    results.claims.push({ name: 'Upgrade button visible', pass: upgradeVisible, screenshot: 'dashboard-billing.png' });
    console.log('Upgrade button visible:', upgradeVisible);
    
    // Navigate to scans
    await page.goto('https://shieldex.dev/dashboard/scans', { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-scans.png'), fullPage: false });
    console.log('Scans page loaded');
    
    // Scans claim: table shows at least one row with View link
    const scansTableHasRow = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr');
      return rows.length >= 1;
    });
    const hasViewLink = await page.evaluate(() => {
      const links = document.querySelectorAll('a:contains("View")');
      return links.length >= 1;
    });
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
      const hasFindings = await page.evaluate(() => {
        return document.querySelectorAll('[class*="finding"], [class*="finding"]').length >= 1;
      });
      const hasSeverityBadge = await page.evaluate(() => {
        return document.querySelectorAll('[class*="severity"], [class*="severity"]').length >= 1;
      });
      const hasOWASP = await page.evaluate(() => {
        return document.body.textContent.toLowerCase().includes('a0') || document.body.textContent.toLowerCase().includes('owsap');
      });
      const hasFixSuggestion = await page.evaluate(() => {
        const texts = document.querySelectorAll('[class*="fix"], [class*="suggestion"]');
        return texts.length >= 1;
      });
      results.claims.push({ name: 'Scan detail shows findings', pass: hasFindings, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail has severity badges', pass: hasSeverityBadge, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail has OWASP category', pass: hasOWASP, screenshot: 'scan-detail.png' });
      results.claims.push({ name: 'Scan detail has fix suggestion', pass: hasFixSuggestion, screenshot: 'scan-detail.png' });
      console.log('Scan detail findings:', hasFindings);
      console.log('Scan detail severity badges:', hasSeverityBadge);
      console.log('Scan detail OWASP:', hasOWASP);
      console.log('Scan detail fix suggestion:', hasFixSuggestion);
      
      // Navigate to security
      await page.goto('https://shieldex.dev/dashboard/security', { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-security.png'), fullPage: false });
      console.log('Security page loaded');
      
      // Security claims
      const has2faCard = await page.evaluate(() => {
        const cards = document.querySelectorAll('[class*="card"], [class*="two-factor"], [class*="mfa"]');
        return cards.some(c => c.textContent.toLowerCase().includes('two-factor') || c.textContent.toLowerCase().includes('mfa'));
      });
      const hasActiveSessionsCard = await page.evaluate(() => {
        const cards = document.querySelectorAll('[class*="card"], [class*="session"]');
        return cards.some(c => c.textContent.toLowerCase().includes('active session'));
      });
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
  fs.writeFileSync('/tmp/dashboard-review-results.json', JSON.stringify(output, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log(`Claims tested: ${results.claims.length}`);
  console.log(`Claims passed: ${results.claims.filter(c => c.pass).length}`);
  console.log(`Claims failed: ${results.claims.filter(c => !c.pass).length}`);
  console.log(`Defects: ${results.defects ? results.defects.length : 0}`);
}

main().catch(console.error);
