// Frame pacing of the hero scene on an emulated phone with a slowed CPU. Relative numbers only: not a real iPhone.
// Usage: node scripts/phone-fps.mjs [cpuSlowdown] (needs the preview on :4173)
import { chromium, devices } from '@playwright/test';
const browser = await chromium.launch();
const runs = [];
for (let i = 0; i < 3; i++) {
  const context = await browser.newContext(devices['iPhone 13']);
  const page = await context.newPage();
  await page.goto(process.env.URL ?? 'http://127.0.0.1:4173/');
  await page.waitForSelector('body.ready');
  await page.waitForTimeout(2500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.argv[2] ?? 4) });
  runs.push(await page.evaluate(() => new Promise(done => {
    const pin = document.querySelector('.track').offsetHeight - document.querySelector('.stage').offsetHeight;
    const marks = [];
    document.querySelector('.hero-actions a[href="#series"]').click();
    requestAnimationFrame(function f(t) {
      const p = scrollY / pin;
      marks.push([t, p]);
      if (p < .999) return requestAnimationFrame(f);
      const bands = { push: [0, .23], rise: [.23, .46], hold: [.46, .54], wipe: [.54, .81], dock: [.81, 1] }, out = {};
      for (const [name, [a, b]] of Object.entries(bands)) {
        const gaps = marks.slice(1).map(([t, p], i) => [t - marks[i][0], p]).filter(([, p]) => p > a && p <= b).map(g => g[0]).sort((x, y) => x - y);
        out[name] = { fps: Math.round(1000 * gaps.length / gaps.reduce((s, g) => s + g, 0)), worst: Math.round(gaps.at(-1)) };
      }
      done(out);
    });
  })));
  await context.close();
}
for (const k of Object.keys(runs[0])) console.log(k.padEnd(5), 'fps', runs.map(r => r[k].fps).join(' / '), ' worst ms', runs.map(r => r[k].worst).join(' / '));
await browser.close();
