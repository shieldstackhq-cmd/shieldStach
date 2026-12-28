import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = 'https://shieldex.dev';
const SCREENSHOT_DIR = '/tmp/screenshots';
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const results = { claims: [], defects: [], consoleErrors: [], pages: [] };

async function setupBrowser(width, height) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  return { browser, context, page };
}

async function runClaims(page, claims) {
  const out = [];
  for (const claim of claims) {
    try {
      const pass = await page.evaluate(claim.fn);
      out.push({ name: claim.name, pass, screenshot: claim.screenshot });
      results.claims.push({ name: claim.name, pass, screenshot: claim.screenshot });
    } catch (e) {
      out.push({ name: claim.name, pass: false, error: e.message, screenshot: claim.screenshot });
      results.claims.push({ name: claim.name, pass: false, error: e.message, screenshot: claim.screenshot });
    }
  }
  return out;
}

async function checkDefects(page, url) {
  const defects = [];
  // Horizontal scroll
  const hasHScroll = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (hasHScroll) {
    defects.push({ type: 'horizontal-scroll', url, severity: 'blocker' });
  }
  // Broken images
  const brokenImages = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs.filter(img => img.naturalWidth === 0 && img.src).map(img => img.src);
  });
  for (const src of brokenImages) {
    defects.push({ type: 'broken-image', url, detail: src, severity: 'blocker' });
  }
  // Console errors tracked separately
  // Font check
  const fontLoaded = await page.evaluate(() => document.fonts.check('16px "Instrument Serif"'));
  if (!fontLoaded) {
    defects.push({ type: 'font-not-loaded', url, detail: 'Instrument Serif', severity: 'minor' });
  }
  return defects;
}

// Pages to review
const pages = [
  { url: '/', name: 'homepage' },
  { url: '/pricing', name: 'pricing' },
  { url: '/docs', name: 'docs' },
  { url: '/security', name: 'security' },
  { url: '/login', name: 'login' },
  { url: '/signup', name: 'signup' },
  { url: '/verify-email?token=fake', name: 'verify-email' },
  { url: '/forgot-password', name: 'forgot-password' },
  { url: '/trust', name: 'trust' },
  { url: '/trust/directory', name: 'trust-directory' },
  { url: '/privacy', name: 'privacy' },
  { url: '/terms', name: 'terms' },
  { url: '/refunds', name: 'refunds' },
  { url: '/dpa', name: 'dpa' },
  { url: '/about', name: 'about' },
];

// Claims per page
const pageClaims = {
  homepage: [
    { name: 'Hero headline visible above fold', fn: () => { const h = document.querySelector('h1'); return h && h.getBoundingClientRect().top < window.innerHeight && h.textContent.includes('enterprise security review'); }, screenshot: 'homepage' },
    { name: 'Footer has status pill', fn: () => { const footer = document.querySelector('footer'); return footer && footer.textContent.includes('operational'); }, screenshot: 'homepage' },
  ],
  pricing: [
    { name: 'Three plan cards visible', fn: () => { const cards = document.querySelectorAll('[class*="card"], [class*="plan"], [class*="pricing"]'); return cards.length >= 3 || document.body.textContent.includes('Starter') && document.body.textContent.includes('Growth'); }, screenshot: 'pricing' },
    { name: 'Pricing shows $299 and $999', fn: () => { const text = document.body.textContent; return text.includes('$299') && text.includes('$999'); }, screenshot: 'pricing' },
  ],
  login: [
    { name: 'Email and password inputs present', fn: () => { const inputs = document.querySelectorAll('input[type="email"], input[type="password"], input[name="email"], input[name="password"]'); return inputs.length >= 2; }, screenshot: 'login' },
    { name: 'Sign in button present', fn: () => { const btns = Array.from(document.querySelectorAll('button')); return btns.some(b => b.textContent.toLowerCase().includes('sign in') || b.textContent.toLowerCase().includes('log in')); }, screenshot: 'login' },
  ],
  signup: [
    { name: 'Signup form present', fn: () => { const inputs = document.querySelectorAll('input'); return inputs.length >= 3; }, screenshot: 'signup' },
  ],
  'verify-email': [
    { name: 'Shows error for fake token', fn: () => { const text = document.body.textContent.toLowerCase(); return text.includes('invalid') || text.includes('expired') || text.includes('error') || text.includes('not found'); }, screenshot: 'verify-email' },
  ],
  privacy: [
    { name: 'Privacy Policy heading present', fn: () => { const h = document.querySelectorAll('h1, h2'); return Array.from(h).some(el => el.textContent.includes('Privacy')); }, screenshot: 'privacy' },
  ],
  terms: [
    { name: 'Terms heading present', fn: () => { const h = document.querySelectorAll('h1, h2'); return Array.from(h).some(el => el.textContent.toLowerCase().includes('terms')); }, screenshot: 'terms' },
  ],
};

async function main() {
  // Review each page at both viewports
  for (const pg of pages) {
    const url = BASE + pg.url;
    console.log(`\n=== Reviewing ${pg.name} (${url}) ===`);
    
    for (const vp of [{ w: 1440, h: 900, suffix: 'desktop' }, { w: 375, h: 812, suffix: 'mobile' }]) {
      const { browser, page } = await setupBrowser(vp.w, vp.h);
      const consoleErrors = [];
      page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
      page.on('pageerror', err => consoleErrors.push(err.message));
      
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(2000);
        
        const ssPath = path.join(SCREENSHOT_DIR, `${pg.name}-${vp.suffix}.png`);
        await page.screenshot({ path: ssPath, fullPage: false });
        
        // Check defects
        const defects = await checkDefects(page, url);
        results.defects.push(...defects);
        results.consoleErrors.push(...consoleErrors.map(e => ({ page: pg.name, viewport: vp.suffix, error: e })));
        
        // Run claims (only on desktop)
        if (vp.suffix === 'desktop') {
          const claims = pageClaims[pg.name] || [];
          for (const claim of claims) {
            try {
              const pass = await page.evaluate(claim.fn);
              results.claims.push({ page: pg.name, name: claim.name, pass, screenshot: ssPath });
              console.log(`  CLAIM: ${claim.name} → ${pass ? 'PASS' : 'FAIL'}`);
            } catch (e) {
              results.claims.push({ page: pg.name, name: claim.name, pass: false, error: e.message, screenshot: ssPath });
              console.log(`  CLAIM: ${claim.name} → FAIL (${e.message})`);
            }
          }
        }
        
        results.pages.push({ name: pg.name, url, viewport: vp.suffix, screenshot: ssPath, consoleErrors: consoleErrors.length, defects: defects.length });
        console.log(`  Screenshot: ${ssPath} | Console errors: ${consoleErrors.length} | Defects: ${defects.length}`);
        if (consoleErrors.length > 0) console.log(`  ERRORS: ${consoleErrors.join('; ')}`);
        if (defects.length > 0) console.log(`  DEFECTS: ${JSON.stringify(defects)}`);
      } catch (e) {
        console.log(`  ERROR loading ${url}: ${e.message}`);
        results.pages.push({ name: pg.name, url, viewport: vp.suffix, error: e.message });
      }
      
      await browser.close();
    }
  }
  
  // Write results
  fs.writeFileSync('/tmp/visual-review-results.json', JSON.stringify(results, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log(`Pages reviewed: ${results.pages.length}`);
  console.log(`Claims tested: ${results.claims.length}`);
  console.log(`Claims passed: ${results.claims.filter(c => c.pass).length}`);
  console.log(`Claims failed: ${results.claims.filter(c => !c.pass).length}`);
  console.log(`Defects found: ${results.defects.length}`);
  console.log(`Console errors: ${results.consoleErrors.length}`);
  console.log(`Screenshots saved to: ${SCREENSHOT_DIR}`);
}

main().catch(console.error);
