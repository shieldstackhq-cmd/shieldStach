const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('https://shieldex.dev/signup', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  const inputs = await page.$$eval('input', els => els.map(e => ({ name: e.name, type: e.type, placeholder: e.placeholder })));
  console.log("INPUTS:", JSON.stringify(inputs, null, 2));
  const buttons = await page.$$eval('button', els => els.map(e => ({ type: e.type, text: e.textContent.trim() })));
  console.log("BUTTONS:", JSON.stringify(buttons, null, 2));
  await browser.close();
})();
