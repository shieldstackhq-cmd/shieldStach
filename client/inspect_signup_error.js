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
  // Get the error details
  const errorDiv = await page.$('[role="alert"], .error, .bg-red, .text-red');
  if (errorDiv) {
    const errText = await errorDiv.textContent();
    console.log("ERROR:", errText);
  }
  // Check network errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.waitForTimeout(2000);
  console.log("CONSOLE ERRORS:", errors);
  await browser.close();
})();
