// Plays the hero scene at large sizes, with and without reduced motion, and captures rest, middle and end.
// Usage: node scripts/wide-qa.mjs [label] (needs the preview on :4173, or URL=https://...)
import { chromium } from '@playwright/test';
const label = process.argv[2] ?? 'after', out = `.astro/qa/wide/${label}`;
const browser = await chromium.launch();
for (const [w, h, reducedMotion] of [[1366,768],[1920,1080],[2560,1440],[3440,1440],[3840,2160],[1920,1080,'reduce']]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion });
  const page = await context.newPage();
  const errors = [];
  page.on('console', m => /warn|error/.test(m.type()) && errors.push(m.text()));
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(process.env.URL ?? 'http://127.0.0.1:4173/', { waitUntil: 'load' });
  await page.waitForSelector('body:is(.ready,.static)');
  await page.waitForTimeout(2500);
  const name = `${out}-${w}${reducedMotion ? '-reduce' : ''}`;
  await page.screenshot({ path: name + '-0.jpeg', type: 'jpeg', quality: 60 });
  await page.mouse.move(w / 2, h / 2);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(1900);
  await page.screenshot({ path: name + '-1.jpeg', type: 'jpeg', quality: 60 });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: name + '-2.jpeg', type: 'jpeg', quality: 60 });
  console.log(w, h, reducedMotion ?? '', await page.evaluate(() => {
    const pin = document.querySelector('.track').offsetHeight - document.querySelector('.stage').offsetHeight;
    return { cls: document.body.className, y: scrollY, pin };
  }), errors);
  await context.close();
}
await browser.close();
