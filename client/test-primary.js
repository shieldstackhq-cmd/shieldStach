const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:3001/');
  await page.waitForTimeout(2000);
  
  // Check what elements have bg-[#A78BFA] in class
  const elements = await page.$$eval('button, a, span, div', els => 
    els.filter(e => e.className && e.className.includes('A78BFA'))
  );
  console.log('Elements with A78BFA in className:');
  elements.forEach((e, i) => {
    console.log(`  ${i}: tag=${e.tagName}, class=${e.className}`);
  });
  
  // Check primary buttons more specifically  
  const primaryBtns = await page.$$eval('button', els => 
    els.filter(e => e.className && e.className.includes('bg-[#A78BFA]'))
  );
  console.log('\nPrimary buttons (button tags with bg-[#A78BFA]):');
  primaryBtns.forEach((e, i) => {
    console.log(`  ${i}: innerText=${e.innerText?.substring(0, 30)}, class=${e.className}`);
  });
  
  // Check all links
  const allLinks = await page.$$eval('a', els => els.filter(e => e.href));
  console.log('\nAll links:');
  allLinks.forEach((e, i) => {
    console.log(`  ${i}: href=${e.href}, class=${e.className}, innerText=${e.innerText?.substring(0, 30)}`);
  });
  
  // Check h1 and nav
  const h1 = page.locator('h1').first();
  const h1Box = await h1.boundingBox();
  const navBoxes = await page.locator('nav').all();
  console.log('\nH1 boundingBox:', h1Box);
  console.log('Number of nav elements:', navBoxes.length);
  for (let i = 0; i < navBoxes.length; i++) {
    const nb = navBoxes[i];
    const box = await nb.boundingBox();
    console.log(`  nav ${i}: top=${box.top}, height=${box.height}`);
  }
  
  await browser.close();
})();