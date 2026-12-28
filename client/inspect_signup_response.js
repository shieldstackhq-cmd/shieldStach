const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('https://shieldex.dev/signup', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const email = `shieldstackhq+journey-${Date.now()}@gmail.com`;
  const inputs = await page.$$('input');
  await inputs[0].fill(email);
  await inputs[1].fill('JourneyTest12345!');
  await inputs[2].fill('Journey Test');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(5000);
  const bodyText = await page.textContent('body');
  console.log("BODY TEXT:", bodyText.substring(0, 500));
  console.log("URL:", page.url());
  await browser.close();
})();
