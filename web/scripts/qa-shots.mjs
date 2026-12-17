// QA screenshots: below-hero home sections + /menu at 320/390/768/1440.
// Usage: node scripts/qa-shots.mjs <prefix>   (needs a preview on :4173)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const prefix = process.argv[2] || 'shot';
const base = process.env.BASE || 'http://127.0.0.1:4173';
const out = '.astro/qa/redesign';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
for (const w of [320, 390, 768, 1440]) {
  const page = await browser.newPage({ viewport: { width: w, height: w < 800 ? 844 : 900 } });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  for (const id of ['series', 'menu', 'visit']) {
    const el = await page.$('#' + id);
    if (!el) continue;
    await el.scrollIntoViewIfNeeded();
    await page.evaluate((i) => document.getElementById(i).scrollIntoView({ block: 'start' }), id);
    // Let the staggered torch veils finish before capturing the collection.
    await page.waitForTimeout(id === 'series' ? 2600 : 900);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}/${prefix}-home-${id}-${w}.png` });
  }
  await page.goto(base + '/menu', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${prefix}-menu-${w}.png` });
  await page.close();
}
await browser.close();
console.log('done');
