const { chromium } = require('playwright');

const PAGES = [
  '/',
  '/pricing',
  '/docs',
  '/security',
  '/login',
  '/signup',
  '/dashboard',
  '/dashboard/scans',
  '/dashboard/billing',
  '/dashboard/security',
  '/dashboard/settings',
  '/trust',
  '/trust/directory',
  '/trust/demo',
];

async function checkPage(browser, url, viewport) {
  const page = await browser.newPage();
  await page.setViewportSize(viewport);
  await page.goto('http://localhost:3001' + url, { waitUntil: 'networkidle' });
  
  const title = await page.title();
  const consoleErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  
  await page.waitForTimeout(1000);
  
  const scrollCheck = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const fontsLoaded = await page.evaluate(() => 
    document.fonts.check('16px "Instrument Serif"') && 
    document.fonts.check('16px "Inter"')
  );
  const primaryBtns = await page.$$eval('button, a', els => els.filter(e => e.className && e.className.includes('bg-[#A78BFA]')).length);
  
  // Check h1 overlap with nav
  let h1Overlap = false;
  const h1Box = await page.locator('h1').first().boundingBox();
  const navBox = await page.locator('nav').boundingBox();
  if (h1Box && navBox) {
    h1Overlap = h1Box.y < navBox.y + navBox.height;
  }
  
  const screenshotPath = `/tmp/journey-screenshots/${url.replace(/\//g, '_')}_${viewport.width}x${viewport.height}.png`;
  await page.screenshot({ path: screenshotPath });
  
  const result = {
    url,
    viewport: `${viewport.width}x${viewport.height}`,
    consoleErrors: consoleErrors.length,
    pageErrors: pageErrors.length,
    noHorizontalScroll: scrollCheck,
    fontsLoaded: fontsLoaded,
    primaryBtnCount: primaryBtns,
    h1Overlap: h1Overlap,
    screenshot: screenshotPath,
  };
  
  await page.close();
  return result;
}

async function main() {
  const browser = await chromium.launch();
  const results = [];
  
  for (const url of PAGES) {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
      const result = await checkPage(browser, url, viewport);
      results.push(result);
      console.log(`${result.url} ${result.viewport}: console=${result.consoleErrors} pageerrors=${result.pageErrors} scroll=${result.noHorizontalScroll} fonts=${result.fontsLoaded} primary=${result.primaryBtnCount} h1overlap=${result.h1Overlap}`);
    }
  }
  
  await browser.close();
  
  // Print summary
  console.log('\n=== SUMMARY ===');
  for (const r of results) {
    const pass = r.consoleErrors === 0 && r.pageErrors === 0 && r.noHorizontalScroll && r.fontsLoaded;
    console.log(`${r.url} ${r.viewport}: ${pass ? 'PASS' : 'FAIL'} (console=${r.consoleErrors}, pageerrors=${r.pageErrors}, scroll=${r.noHorizontalScroll}, fonts=${r.fontsLoaded}, primary=${r.primaryBtnCount}, h1overlap=${r.h1Overlap})`);
  }
}

main().catch(console.error);