// Entrance QA: resting geometry, document height and resting screenshots at 390/1366/1920.
// Usage: node scripts/entrance-qa.mjs <label> [--frames]   (needs a preview on :4173)
// --frames also captures entrance frames at 0/300/700/1100/1600 ms (slowed clock not needed: real time).
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const label = process.argv[2] || 'run';
const frames = process.argv.includes('--frames');
const base = process.env.BASE || 'http://127.0.0.1:4173';
const out = '.astro/qa/entrance';
mkdirSync(out, { recursive: true });
const sizes = [[390, 844], [1366, 768], [1920, 1080]];
const probe = ['.top header', '.brand', '.top nav', '.location', 'h1', '.stage h1 > :first-child', '.stage h1 em',
  '.hero-actions .btn', '.hero-actions a + a', '.cup-slot', '.front img', '.caption', '.scroll-cue', '.trim', '#series', '#menu', '#visit'];

const browser = await chromium.launch();
const report = {};
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(base + '/?v=' + Date.now());
  if (frames) {
    for (const at of [0, 300, 700, 1100, 1600]) {
      const wait = at - (Date.now() - t0);
      if (wait > 0) await page.waitForTimeout(wait);
      await page.screenshot({ path: `${out}/${label}-${w}-t${at}.png` });
    }
  }
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${out}/${label}-${w}-rest.png` });
  report[w] = await page.evaluate(sel => {
    const r = { docHeight: document.documentElement.scrollHeight, animations: document.getAnimations().length };
    for (const s of sel) {
      const el = document.querySelector(s);
      if (!el) { r[s] = null; continue; }
      const b = el.getBoundingClientRect();
      r[s] = [b.x, b.y + scrollY, b.width, b.height].map(v => Math.round(v * 10) / 10).join(' ');
    }
    return r;
  }, probe);
  await ctx.close();
}
await browser.close();
writeFileSync(`${out}/${label}.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
