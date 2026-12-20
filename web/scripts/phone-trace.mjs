// Work done while the hero scene plays on an emulated phone, from a Chrome trace: ms per category and event counts.
// Usage: node scripts/phone-trace.mjs (URL=https://... to compare another build)
import { chromium, devices } from '@playwright/test';
import { readFileSync } from 'node:fs';
const browser = await chromium.launch();
const page = await (await browser.newContext(devices['iPhone 13'])).newPage();
await page.goto(process.env.URL ?? 'http://127.0.0.1:4173/');
await page.waitForSelector('body.ready');
await page.waitForTimeout(3000);
const path = '.astro/qa/wide/trace.json';
await browser.startTracing(page, { path, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'cc', 'viz'] });
await page.evaluate(() => document.querySelector('.hero-actions a[href="#series"]').click());
await page.waitForFunction(() => document.body.classList.contains('docked'), null, { timeout: 30000 });
await browser.stopTracing();
const sum = {};
for (const e of JSON.parse(readFileSync(path)).traceEvents) {
  if (e.ph !== 'X' || !['Layout', 'UpdateLayoutTree', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'RasterTask', 'FunctionCall', 'FireAnimationFrame'].includes(e.name)) continue;
  (sum[e.name] ??= { ms: 0, count: 0 }).ms += e.dur / 1000; sum[e.name].count++;
}
for (const v of Object.values(sum)) v.ms = Math.round(v.ms);
console.table(sum);
await browser.close();
