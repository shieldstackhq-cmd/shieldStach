const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('https://shieldex.dev/');
  await page.waitForTimeout(2000);
  const title = await page.title();
  console.log("Page title:", title);
  await page.screenshot({ path: '/tmp/landing.png', fullPage: false });
  console.log("Screenshot saved");
  await browser.close();
  console.log("Browser closed successfully");
})();
