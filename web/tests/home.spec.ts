import { test, expect } from '@playwright/test';

import business from '../../data/business.json' with { type: 'json' };

test('Get directions uses the café pin', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', business.directionsUrl);
});

const scrollHero = async (page: import('@playwright/test').Page, p: number) => {
  await page.evaluate(async p => {
    // A finger on the screen keeps the scene controller from completing a pose we want to inspect.
    dispatchEvent(new Event(p > 0 && p < 1 ? 'touchstart' : 'touchend'));
    const track = document.querySelector<HTMLElement>('.track')!;
    window.scrollTo(0, (track.offsetHeight - document.querySelector<HTMLElement>('.stage')!.offsetHeight) * p);
    await new Promise(requestAnimationFrame);
  }, p);
};

test('hero runs: headline, rise, seal docks into the header', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/ready/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Meet me at\s*Seventeen\./);
  await scrollHero(page, .5);
  await expect(page.locator('.hero-copy')).toHaveCSS('opacity', '0');
  await scrollHero(page, 1.15);
  await expect(page.locator('body')).toHaveClass(/docked/);
  await expect(page.locator('.brand-seal')).toHaveCSS('opacity', '1');
});

test('reload mid-scroll restores the same state', async ({ page }) => {
  await page.goto('/');
  await scrollHero(page, 1.15);
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/ready/);
  await expect(page.locator('body')).toHaveClass(/docked/);
});

// Task 008 replaces the fixed 18svh overlap with the full stage below the header.
test('series enters during docking and releases at its natural offset', async ({ page }) => {
  for (const [width, height] of [[320,844], [360,640], [390,844], [768,844], [1366,768], [1440,900], [1920,870], [1920,1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('body')).toHaveClass(/ready/);
    const natural = await page.locator('#series').evaluate(el => (el as HTMLElement).offsetTop);
    const header = (await page.locator('.top').boundingBox())!.height;
    for (const p of [.935, 1]) {
      await scrollHero(page, p);
      for (const selector of ['.series-head .eyebrow', '.series-head h2']) {
        const box = (await page.locator(selector).boundingBox())!;
        expect(box.y).toBeGreaterThan(header);
        expect(box.y + box.height).toBeLessThan(height);
      }
      await expect(page.locator('.series-head')).toHaveCSS('opacity', '1');
    }
    const top = (await page.locator('#series').boundingBox())!.y;
    expect(Math.abs(top - header)).toBeLessThanOrEqual(1);
    expect(Math.abs(top + await page.evaluate(() => scrollY) - natural)).toBeLessThanOrEqual(1);
    const product = page.locator('.trio li').first();
    const y = (await product.boundingBox())!.y;
    await page.evaluate(() => scrollBy(0, 40));
    expect((await product.boundingBox())!.y).toBeCloseTo(y - 40, 1);
  }
});

test('flings and reversals paint the destination on the next frame', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/ready/);
  for (const [width, height] of [[1366,768], [390,844], [844,390]]) {
    await page.setViewportSize({ width, height });
    // Wait for the resize refresh to measure the new slot before testing single frames.
    await scrollHero(page, 1.1);
    await expect.poll(() => page.evaluate(() => {
      const seal = document.querySelector('.seal')!.getBoundingClientRect();
      const target = document.querySelector('.brand-seal')!.getBoundingClientRect();
      return Math.hypot(seal.x - target.x, seal.y - target.y);
    })).toBeLessThan(1);
    await scrollHero(page, 0);
    const states = await page.evaluate(async () => {
      const pin = document.querySelector<HTMLElement>('.track')!.offsetHeight - innerHeight;
      const opacity = (s: string) => getComputedStyle(document.querySelector(s)!).opacity;
      const results = [];
      dispatchEvent(new Event('touchstart')); // hold the intermediate poses
      for (const p of [1.1, 0, 1.1, 0, 1.1, 0, .4, 1.1, .7, 0]) {
        scrollTo(0, pin * p);
        await new Promise(requestAnimationFrame);
        results.push({ p, docked: document.body.classList.contains('docked'), light: document.body.classList.contains('light'),
          copy: opacity('.hero-copy'), seal: opacity('.seal'), series: opacity('.series-head'), icon: opacity('.brand-seal'),
          crust: opacity('.top-down') });
      }
      return results;
    });
    for (const { p, ...state } of states) {
      expect(state, `${width} at ${p}`).toEqual({
        docked: p > 1, light: p > 1, copy: String(+(p === 0)), seal: String(+(p === .7)),
        series: String(+(p > 1)), icon: String(+(p !== .7)), crust: String(+(p === .4)),
      });
    }
  }
});

test('menu shortcuts open each group and the full menu', async ({ page }) => {
  for (const [group, id] of [['coffee','premium-iced-espresso'], ['other-drinks','matcha-series'], ['food','solo-snacks']]) {
    await page.goto('/');
    await page.locator('#menu a[href$="=' + group + '"]').click();
    await expect(page.locator('#' + id)).toBeVisible();
    await expect(page.locator('.tabs [aria-current]')).toHaveAttribute('data-group', group);
  }
  await page.goto('/');
  await page.getByText('View full menu').click();
  await expect(page.getByRole('table')).toHaveCount(28);
});

test('reduced motion: static cup, no pin, scene on request', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/static/);
  await expect(page.locator('.stage')).toHaveCSS('position', 'relative');
  // The series follows the hero directly: no bare stills in between.
  const bottom = await page.locator('.stage').evaluate(el => el.getBoundingClientRect().bottom);
  expect(Math.abs((await page.locator('#series').boundingBox())!.y - bottom)).toBeLessThanOrEqual(1);
  const play = page.getByRole('button', { name: 'Play the animation' });
  await play.click();
  await expect(page.locator('body')).toHaveClass(/docked/, { timeout: 15000 });
  await expect(play).toBeHidden();
  await expect(page.locator('#series')).toBeFocused();
  await context.close();
});

test('without JavaScript the content is all there', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.front img')).toBeVisible();
  expect((await page.locator('.track').boundingBox())!.height).toBeLessThanOrEqual(800); // no empty pin
  await expect(page.getByRole('heading', { name: 'The Egg Brûlée Series' })).toBeAttached();
  await expect(page.locator('.trio li')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'See you at Seventeen.' })).toBeAttached();
  await expect(page.locator('body')).not.toContainText('₱0');
  await context.close();
});

test('360 px has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/');
  for (const p of [0, .5, 1.2]) {
    await scrollHero(page, p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  }
});

for (const [width, height] of [[390, 844], [1366, 768]]) {
  test(`cold hero, keyboard, restored pin and dock at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // Hold the enhancement layer so we can measure the server-rendered cup.
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/top-cut.*.webp', async route => { await gate; await route.continue(); });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    // Measure the resting composition, not a frame of the first-load entrance.
    await page.evaluate(() => (window as unknown as { d17StopEntrance?: () => void }).d17StopEntrance?.());
    const cup = page.locator('.front img');
    await cup.evaluate(img => (img as HTMLImageElement).decode());
    const initial = await cup.boundingBox();
    await expect(page.locator('body')).not.toHaveClass(/ready/);
    release();
    await expect(page.locator('body')).toHaveClass(/ready/);
    expect(await cup.boundingBox()).toEqual(initial);
    const visit = page.locator('header a[href="#visit"]');
    await visit.focus();
    await page.keyboard.press('Tab');
    const menu = page.locator('.hero-actions .btn');
    await expect(menu).toBeFocused();
    await expect(menu).toHaveCSS('outline-style', 'solid');
    await scrollHero(page, .5);
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/ready/);
    await expect(page.locator('.hero-copy')).toBeHidden();
    expect(await page.evaluate(() => scrollY / (document.querySelector<HTMLElement>('.track')!.offsetHeight - innerHeight))).toBeCloseTo(1, 2); // restored between rests: straight to the nearest one
    await visit.focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('.stage a:focus')).toHaveCount(0);
    for (const p of [.93, 1, 1.2]) {
      await scrollHero(page, p);
      const logo = (await page.locator('.brand-seal').boundingBox())!;
      const seal = (await page.locator('.seal').boundingBox())!;
      for (const key of ['x','y','width','height'] as const) expect(Math.abs(seal[key] - logo[key])).toBeLessThan(1);
    }
    await expect(page.locator('.seal')).toHaveCSS('opacity', '0');
    await expect(page.locator('.brand-seal')).toHaveCSS('opacity', '1');
    await scrollHero(page, 0);
    await expect(menu).toBeVisible();
    expect(await cup.boundingBox()).toEqual(initial);
  });
}

test('late top and seal decodes do not replay the pin after a series jump', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/(top|seal)\.[^/]+\.webp$/, async route => {
    await gate;
    await route.continue();
  });
  // The eager header icon must finish before window.load starts the enhancement.
  await page.route('**/seal.*.webp', route => route.continue(), { times: 1 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.top-down', { state: 'attached' });
  await page.getByText('Explore the series').click();
  await expect(page.locator('.series-head')).toBeInViewport();
  release();
  await expect(page.locator('body')).toHaveClass(/docked/);
  await expect(page.locator('.series-head')).toBeInViewport();
  await expect(page.locator('.seal')).toHaveCSS('opacity', '0');
});

test('hero links, Back and deep links', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/ready/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  for (const link of await page.locator('.top a:visible, .stage a:visible').all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByText('View menu', { exact: true }).click();
  await expect(page).toHaveURL(/\/menu\/?$/);
  await page.goBack();
  await page.getByText('Explore the series').click();
  await expect(page.locator('body')).toHaveClass(/docked/);
  await expect(page.locator('.trio')).toBeInViewport();
  await page.goBack();
  await expect(page.locator('.hero-copy')).toBeVisible();
  await page.getByText('Visit us', { exact: true }).click();
  await expect(page.locator('#visit')).toBeInViewport();
  for (const id of ['series', 'visit']) {
    await page.goto('/menu');
    if (id === 'visit') await page.getByText('Visit us', { exact: true }).click();
    else await page.goto('/#series');
    await expect(page.locator('body')).toHaveClass(/docked/);
    await expect(page.locator('#' + id)).toBeInViewport();
  }
});

// Scene controller (src/scripts/scenes.ts): one gesture plays one whole scene, and the page never rests between two.
const progress = (page: import('@playwright/test').Page) => page.evaluate(() =>
  +(scrollY / (document.querySelector<HTMLElement>('.track')!.offsetHeight - document.querySelector<HTMLElement>('.stage')!.offsetHeight)).toFixed(3));
const openHero = async (page: import('@playwright/test').Page) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/ready/);
  await page.mouse.move(400, 400);
};

test('one notch, a huge delta or a key each play exactly one scene', async ({ page }) => {
  test.setTimeout(60_000); // eight full scenes
  for (const act of [() => page.mouse.wheel(0, 100), () => page.mouse.wheel(0, 5000), () => page.keyboard.press('ArrowDown'), () => page.keyboard.press('Space')]) {
    await openHero(page);
    await act();
    await expect.poll(() => progress(page)).toBe(1);
    await page.waitForTimeout(300);
    expect(await progress(page)).toBe(1);
    await page.mouse.wheel(0, -100);
    await expect.poll(() => progress(page)).toBe(0);
    await expect(page.locator('.hero-actions .btn')).toBeVisible();
  }
});

test('an opposite gesture turns a running scene around', async ({ page }) => {
  await openHero(page);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => progress(page)).toBeGreaterThan(.3);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => progress(page)).toBe(0);
});

test('a nudge does nothing and reading below the series is native', async ({ page }) => {
  await openHero(page);
  await page.mouse.wheel(0, 4);
  await page.waitForTimeout(300);
  expect(await progress(page)).toBe(0);
  await scrollHero(page, 1);
  const at = await page.evaluate(() => scrollY);
  await page.waitForTimeout(200);
  await page.mouse.wheel(0, 130);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(at + 130);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBe(at + 130);
});

test('scrolling up from content stops at the series first', async ({ page }) => {
  await openHero(page);
  await scrollHero(page, 1);
  await page.evaluate(() => scrollBy(0, 250));
  await page.waitForTimeout(200);
  await page.mouse.wheel(0, -900);
  await page.waitForTimeout(500);
  expect(await progress(page)).toBe(1);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => progress(page)).toBe(0);
});

test('a position left between rests completes itself; links win over a running scene', async ({ page }) => {
  await openHero(page);
  await page.evaluate(() => scrollTo(0, 400));
  await expect.poll(() => progress(page)).toBe(1);
  await scrollHero(page, 0);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => progress(page)).toBeGreaterThan(.2);
  await page.getByText('Visit us', { exact: true }).click();
  await page.waitForTimeout(400);
  await expect(page.locator('#visit h2')).toBeInViewport();
  await expect(page.locator('body')).toHaveClass(/docked/);
});

test('Tab order continues after Explore the series', async ({ page }) => {
  await openHero(page);
  await page.getByRole('link', { name: 'Explore the series' }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => progress(page)).toBe(1);
  await page.waitForTimeout(100);
  await page.keyboard.press('Tab');
  await expect(page.getByText('View full menu')).toBeFocused();
});

test('phones play the scene with the page standing still, forward and back', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/ready/);
  const swipe = (by: number) => page.evaluate(by => {
    const send = (name: string, y?: number) => document.body.dispatchEvent(Object.assign(
      new Event(name, { bubbles: true, cancelable: true }), { touches: y === undefined ? [] : [{ clientX: 150, clientY: y }] }));
    send('touchstart', 300); send('touchmove', 300 - by / 2); send('touchmove', 300 - by); send('touchend');
  }, by);
  for (let round = 0; round < 2; round++) {
    await swipe(60);
    await expect(page.locator('.hero-copy')).toBeHidden();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('body')).toHaveClass(/docked/, { timeout: 10000 });
    await expect(page.locator('body')).toHaveClass(/open/);
    const top = await page.locator('#series').evaluate(el => el.getBoundingClientRect().top - document.querySelector('.top')!.getBoundingClientRect().height);
    expect(Math.abs(top)).toBeLessThanOrEqual(1);
    await page.waitForTimeout(400);
    await swipe(-60);
    await expect(page.locator('.hero-copy')).toHaveCSS('opacity', '1', { timeout: 10000 });
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('body')).not.toHaveClass(/docked|open|light/);
  }
  await context.close();
});

test('scrolling before the hero has loaded: no jump, readable header, scene available later', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/top-cut.*.webp', async route => { await gate; await route.continue(); });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const body = page.locator('body');
  const to = (p: number) => page.evaluate(p => {
    scrollTo(0, p * (document.querySelector<HTMLElement>('.track')!.offsetHeight - document.querySelector<HTMLElement>('.stage')!.offsetHeight));
  }, p);
  await to(1.5);
  await expect(body).toHaveClass(/light docked/);
  await to(.5);
  await expect(body).not.toHaveClass(/light|docked/);
  const at = await page.evaluate(() => scrollY);
  release();
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => scrollY)).toBe(at); // still reading: nothing moves
  await expect(body).not.toHaveClass(/ready/);
  await to(0);
  await expect(body).toHaveClass(/ready/);
  await page.mouse.move(195, 300);
  await page.mouse.wheel(0, 100);
  await expect(body).toHaveClass(/docked/, { timeout: 10000 });
});
