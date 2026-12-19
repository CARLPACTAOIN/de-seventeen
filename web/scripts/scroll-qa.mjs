// Scroll behaviour probe: real wheel/touch/key input against the built home page.
// Usage: node scripts/scroll-qa.mjs [label] (needs `npm run preview -- --host 127.0.0.1 --port 4173`)
import { chromium } from '@playwright/test';
const label = process.argv[2] ?? 'after', only = process.argv[3];
const out = `.astro/qa/scroll9/${label}`;
const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--enable-smooth-scrolling'] });
const rows = [];

async function open(width = 1366, height = 768, opts = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...opts });
  const page = await context.newPage();
  page.on('pageerror', e => rows.push({ name: 'PAGE ERROR', error: e.message }));
  await page.goto('http://127.0.0.1:4173/');
  await page.waitForSelector('body.ready');
  await page.mouse.move(width / 2, height / 2);
  const cdp = await context.newCDPSession(page);
  page.probe = { cdp, x: width / 2, y: height / 2 };
  return { page, context, cdp };
}
const state = page => page.evaluate(() => {
  const pin = document.querySelector('.track').offsetHeight - document.querySelector('.stage').offsetHeight;
  return { p: +(scrollY / pin).toFixed(3), past: Math.round(scrollY - pin) };
});
// Sample every frame until the page has been still for 400 ms.
const settle = page => page.evaluate(() => new Promise(done => {
  const t0 = performance.now(); let last = scrollY, still = t0, max = 0, dir = 0, flips = 0, t1 = t0;
  requestAnimationFrame(function f(t) {
    const d = scrollY - last;
    if (d) { const s = Math.sign(d); if (dir && s !== dir) flips++; dir = s; max = Math.max(max, Math.abs(d)); last = scrollY; still = t; }
    t1 = t;
    t - still > 400 ? done({ ms: Math.round(still - t0), maxStep: Math.round(max), flips }) : requestAnimationFrame(f);
  });
}));
// Events go out on a real clock, not one per round trip: gaps and decay are what the controller reads.
const wheel = async (page, deltas, gap = 16) => {
  const { cdp, x, y } = page.probe, t0 = performance.now(), sent = [];
  for (let i = 0; i < deltas.length; i++) {
    const wait = t0 + i * gap - performance.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    sent.push(cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: deltas[i] }));
  }
  await Promise.all(sent);
};
const notches = (n, d = 100) => Array(n).fill(d);
const inertia = (peak, ms = 1200, tau = 325) => [peak * .4, peak * .8, ...Array.from({ length: ms / 16 }, (_, i) => peak * Math.exp(-i * 16 / tau))].map(Math.round).filter(Boolean);
const toSeries = async page => {
  await page.evaluate(() => scrollTo(0, document.querySelector('.track').offsetHeight - document.querySelector('.stage').offsetHeight));
  await page.waitForTimeout(700);
};
const swipe = async (cdp, from, to, steps = 8, x = 195) => {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: from }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: from + (to - from) * i / steps }] });
    await new Promise(r => setTimeout(r, 12));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
async function run(name, act, size, opts) {
  if (only && !name.includes(only)) return;
  const s = await open(...(size ?? []), opts);
  const extra = await act(s);
  const motion = await settle(s.page);
  rows.push({ name, ...await state(s.page), ...motion, ...extra });
  await s.context.close();
}
const phone = [390, 844], touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

await run('1 notch', ({ page }) => wheel(page, [100]));
await run('3 slow notches', ({ page }) => wheel(page, notches(3), 350));
await run('10 fast notches', ({ page }) => wheel(page, notches(10), 30));
await run('one 4000px delta', ({ page }) => wheel(page, [4000]));
await run('tiny 4px nudge', ({ page }) => wheel(page, [4]));
await run('trackpad soft', ({ page }) => wheel(page, inertia(18)));
await run('trackpad fling', ({ page }) => wheel(page, inertia(160, 1600)));
await run('two flings', async ({ page }) => { await wheel(page, inertia(90, 600)); await page.waitForTimeout(200); await wheel(page, inertia(90, 600)); });
await run('reverse mid-transition', async ({ page }) => { await wheel(page, [100]); await page.waitForTimeout(700); await wheel(page, [-100]); });
await run('zigzag', async ({ page }) => { for (const d of [100, -100, 100, -100, 100]) { await wheel(page, [d], 180); } });
await run('series, 1 notch up', async ({ page }) => { await toSeries(page); await wheel(page, [-100]); });
await run('series, 1 notch down', async ({ page }) => { await toSeries(page); await wheel(page, [100]); });
await run('from +600, fling up', async ({ page }) => { await toSeries(page); await page.evaluate(() => scrollBy(0, 600)); await page.waitForTimeout(500); await wheel(page, inertia(-160)); });
await run('from +600, notches up', async ({ page }) => { await toSeries(page); await page.evaluate(() => scrollBy(0, 600)); await page.waitForTimeout(500); await wheel(page, notches(8, -100), 25); });
await run('+600 fling up, then notch', async ({ page }) => { await toSeries(page); await page.evaluate(() => scrollBy(0, 600)); await page.waitForTimeout(500); await wheel(page, inertia(-160)); await page.waitForTimeout(500); await wheel(page, [-100]); });
await run('long steady spin', ({ page }) => wheel(page, notches(45), 80));
for (const key of ['ArrowDown', 'PageDown', 'Space', 'End']) await run('key ' + key, ({ page }) => page.keyboard.press(key));
for (const key of ['ArrowUp', 'PageUp', 'Shift+Space', 'Home']) await run('series, key ' + key, async ({ page }) => { await toSeries(page); await page.keyboard.press(key); });
await run('from +200, key PageUp', async ({ page }) => { await toSeries(page); await page.evaluate(() => scrollBy(0, 200)); await page.waitForTimeout(500); await page.keyboard.press('PageUp'); });
await run('from bottom, key Home', async ({ page }) => { await page.keyboard.press('End'); await page.waitForTimeout(1500); await page.keyboard.press('Home'); });
await run('programmatic jump to 40%', ({ page }) => page.evaluate(() => scrollTo(0, 500)));
await run('touch short swipe', ({ cdp }) => swipe(cdp, 600, 540), phone, touch);
await run('touch hard swipe', ({ cdp }) => swipe(cdp, 750, 150, 5), phone, touch);
await run('touch pull down at top', ({ cdp }) => swipe(cdp, 300, 500), phone, touch);
await run('touch series, swipe back', async ({ page, cdp }) => { await toSeries(page); await swipe(cdp, 300, 420); }, phone, touch);
await run('touch series, read on', async ({ page, cdp }) => { await toSeries(page); await swipe(cdp, 600, 400); }, phone, touch);
await run('touch +300, fling up', async ({ page, cdp }) => { await toSeries(page); await page.evaluate(() => scrollBy(0, 300)); await page.waitForTimeout(400); await swipe(cdp, 200, 700, 5); }, phone, touch);
await run('touch reverse mid-way', async ({ page, cdp }) => { await swipe(cdp, 600, 500); await page.waitForTimeout(400); await swipe(cdp, 400, 500); }, phone, touch);
// Worst case: the browser refuses preventDefault (Chrome does once a trackpad pan has started natively).
const stubborn = page => page.evaluate(() => window.addEventListener('wheel', e => { Object.defineProperty(e, 'cancelable', { value: false }); e.preventDefault = () => {}; }, { capture: true, passive: true }));
const below = async page => { await toSeries(page); await page.evaluate(() => scrollBy(0, 600)); await page.waitForTimeout(500); };
await run('uncancelable fling from hero', async ({ page }) => { await stubborn(page); await wheel(page, inertia(160)); });
await run('uncancelable +600 fling up', async ({ page }) => { await below(page); await stubborn(page); await wheel(page, inertia(-160)); });
await run('3 quick ArrowUp from +60', async ({ page }) => { await toSeries(page); await page.evaluate(() => scrollBy(0, 60)); await page.waitForTimeout(400); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp'); });
await run('held ArrowUp from +300', async ({ page }) => { await toSeries(page); await page.evaluate(() => scrollBy(0, 300)); await page.waitForTimeout(400); for (let i = 0; i < 30; i++) { await page.keyboard.down('ArrowUp'); await page.waitForTimeout(33); } await page.keyboard.up('ArrowUp'); });
await run('scrollbar drag, hold, release', async ({ page }) => {
  await page.mouse.move(1360, 40); await page.mouse.down(); await page.mouse.move(1360, 130, { steps: 8 });
  await page.waitForTimeout(700); const held = (await state(page)).p; await page.mouse.up(); await page.waitForTimeout(50);
  return { held };
});
await run('resize at series', async ({ page }) => { await toSeries(page); await page.setViewportSize({ width: 1100, height: 620 }); await page.waitForTimeout(600); });
await run('resize mid-transition', async ({ page }) => { await wheel(page, [100]); await page.waitForTimeout(600); await page.setViewportSize({ width: 1100, height: 620 }); await page.waitForTimeout(400); });
await run('reload mid-transition', async ({ page }) => { await wheel(page, [100]); await page.waitForTimeout(1300); await page.reload(); await page.waitForSelector('body.ready'); });
await run('Explore link', async ({ page }) => { await page.getByText('Explore the series').click(); });
await run('Explore, then Back', async ({ page }) => { await page.getByText('Explore the series').click(); await page.waitForTimeout(2600); await page.goBack(); });
await run('short landscape phone', ({ cdp }) => swipe(cdp, 250, 120, 6, 400), [740, 330], touch);
console.table(rows);
await browser.close();
