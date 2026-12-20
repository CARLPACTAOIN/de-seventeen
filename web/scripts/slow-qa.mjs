// Scrolls an Android phone while the hero is still loading on a slow connection, and captures what the visitor sees.
// Usage: node scripts/slow-qa.mjs [label] (needs the preview on :4173, or URL=https://...)
import { chromium, devices } from '@playwright/test';
import sharp from 'sharp';
const label = process.argv[2] ?? 'after', dir = '.astro/qa/wide/';
const b = await chromium.launch();
for (const [name, by] of [['small', 150], ['half', 400], ['far', 1500]]) {
  const c = await b.newContext(devices['Pixel 7']), p = await c.newPage(), cdp = await c.newCDPSession(p);
  p.on('pageerror', e => console.log('ERR', e.message));
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 60e3, uploadThroughput: 40e3 });
  const t0 = Date.now();
  await p.goto(process.env.URL ?? 'http://127.0.0.1:4173/', { waitUntil: 'commit' });
  await p.waitForSelector('#visit', { state: 'attached' });
  await p.waitForTimeout(2500);
  const shots = [], snap = async tag => {
    shots.push(await p.screenshot({ scale: 'css' }));
    console.log(label, name, tag, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(await p.evaluate(() => ({ y: Math.round(scrollY), cls: document.body.className,
      pin: document.querySelector('.track').offsetHeight - document.querySelector('.stage').offsetHeight,
      series: Math.round(document.querySelector('.series').getBoundingClientRect().top), cup: document.querySelector('.front img').complete }))));
  };
  await snap('before');
  await p.evaluate(by => new Promise(done => { // a finger-like native scroll, 20 px a frame
    let left = by; requestAnimationFrame(function f() { scrollBy(0, Math.min(20, left)); (left -= 20) > 0 ? requestAnimationFrame(f) : done(); });
  }), by);
  await p.waitForTimeout(400); await snap('scrolled');
  await p.waitForTimeout(12000); await snap('loaded');
  await p.waitForTimeout(900); await snap('+0.9s');
  await p.waitForTimeout(3500); await snap('settled');
  const tiles = await Promise.all(shots.map(async (s, i) => ({ input: await sharp(s).resize(320).toBuffer(), left: i * 330, top: 0 })));
  await sharp({ create: { width: 1640, height: 652, channels: 3, background: '#f0f' } }).composite(tiles).jpeg().toFile(`${dir}slow-${label}-${name}.jpg`);
  await c.close();
}
await b.close();
