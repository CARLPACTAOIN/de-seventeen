import { test, expect } from '@playwright/test';
import menu from '../../data/menu.draft.json' with { type: 'json' };
import { groups } from '../src/menu-groups';

test('full menu matches every category, item, price, note and option', async ({ page }) => {
  await page.goto('/menu?view=all');
  await expect(page.locator('body')).not.toContainText('₱0');
  const ids = groups.flatMap(g => g.chips.flatMap(s => s.categories));
  expect(await page.locator('article:visible').evaluateAll(nodes => nodes.map(n => n.id))).toEqual(ids);
  expect(ids).toHaveLength(menu.categories.length);
  const actual = await page.locator('article:visible').evaluateAll(nodes => nodes.map(n => ({
    title: n.querySelector('h3')!.textContent,
    note: n.querySelector('.note')?.textContent ?? '',
    rows: [...n.querySelectorAll('tbody tr')].map(row => ({
      id: row.getAttribute('data-id'), name: row.querySelector('.name')!.textContent,
      description: row.querySelector('th small')?.textContent ?? '',
      placeholder: !!row.querySelector('td small'), newItem: !!row.querySelector('.new'),
      prices: Object.fromEntries([...row.querySelectorAll<HTMLElement>('[data-size]')].map(p =>
        [p.dataset.size, Number(p.textContent.split('₱')[1])])),
    })),
  })));
  expect(actual).toEqual(ids.map(id => {
    const c = menu.categories.find(cat => cat.id === id)!;
    return { title: c.title, note: c.note ?? '', rows: c.items.map(i => ({
      id: i.id, name: i.name, description: 'description' in i ? i.description : '',
      placeholder: 'placeholder' in i && !!i.placeholder, newItem: 'newOnPoster' in i && i.newOnPoster,
      prices: Object.fromEntries(Object.entries(i.prices ?? {}).filter(([,p]) => p != null)),
    })) };
  }));
  const items = menu.categories.flatMap(c => c.items.map(i => i.id));
  await expect(page.locator('tbody tr:visible')).toHaveCount(items.length);
  expect(new Set(items).size).toBe(items.length);
  const options = menu.categories.find(c => c.id === 'overload-sandwiches')!.options!;
  const extras = [menu.refreshersAddOnsPHP, { ...options.breadExtraPHP, ...options.addOnsPHP }, menu.foodAddOnsPHP];
  expect(await page.locator('.extras li:visible').allTextContents()).toEqual(extras.flatMap(set =>
    Object.entries(set).map(([key, value]) => key + ' ' + (value ? '₱' + value : '(included)'))));
  await expect(page.locator('#overload-sandwiches')).toContainText(options.eggStyle!.join(', '));
});

test('global normalized search, duplicate names and mixed sizes', async ({ page }) => {
  await page.goto('/menu?group=food');
  const search = page.getByRole('searchbox');
  for (const q of ['creme', 'creme brulee', 'brulee', 'brûlée']) {
    await search.fill(q);
    await expect(page.locator('#vietnamese-egg-brulee-series')).toBeVisible();
  }
  for (const [q, name] of [['cafe','Café Latte'], ['milk tea','Okinawa'], ['milktea','Taro'],
    ['egg chicken ham cheese','Egg, Chicken Ham & Cheese'], ['honey butter','Flavored Chicken Fillet']]) {
    await search.fill(q);
    await expect(page.locator('.name:visible').filter({hasText:name}).first()).toBeVisible();
  }
  await search.fill('spanish  latte');
  await expect(page.locator('tbody tr:visible')).toHaveCount(3);
  await expect(page.locator('.source:visible')).toHaveText(['Premium Iced Espresso','Iced Coffee']);
  await search.fill('flavored fries');
  await expect(page.locator('#solo-snacks td:visible')).toHaveText('Medium ₱50 · Large ₱60');
});

test('links, search, clear, history and hot crossover', async ({ page }) => {
  await page.goto('/menu');
  const link = (name: string) => page.getByRole('link', { name, exact: true });
  await expect(page.locator('.chips [aria-current]:visible')).toHaveText('Iced');
  await link('Other drinks').click();
  await link('Hot choco & matcha').click();
  await expect(page.locator('#hot-drinks')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#matcha-series')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#hot-drinks')).toBeVisible();
  await link('Food').click();
  await link('Sandwiches').click();
  const search = page.getByRole('searchbox');
  await search.fill('spanish');
  await expect(page).toHaveURL(/group=food&sub=sandwiches&q=spanish/);
  await page.reload();
  await expect(search).toHaveValue('spanish');
  await search.fill('unknown');
  await expect(page.getByText('Nothing matches “unknown”.')).toBeVisible();
  await page.locator('#empty button').click();
  await expect(page.locator('#sandwich')).toBeVisible();
  await search.fill('lime');
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await search.fill('coffee');
  await search.fill('');
  await expect(page.locator('#sandwich')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#solo-snacks')).toBeVisible();
});

test('legacy and category URLs select the right chip', async ({ page }) => {
  for (const [url, id] of [['?group=meals&cat=pasta','pasta'], ['#group-matcha','matcha-series'],
    ['#group-other-drinks','haven-series'], ['#rice-bowl-beef-tapa','rice-bowl-beef-tapa']]) {
    await page.goto('/menu' + url);
    await expect(page.locator('#' + id)).toBeInViewport();
  }
});

test('keyboard order, focus, sticky sizes and search scroll restoration', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/menu?view=all');
  const search = page.getByRole('searchbox');
  await search.focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('.tabs a').first()).toHaveCSS('outline-width','3px');
  await page.evaluate(() => { document.querySelector('input')!.focus(); scrollTo(0, 500); });
  await page.keyboard.type('waffle');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => scrollY)).toBe(500);
  await expect.poll(() => page.evaluate(() => Math.abs(document.querySelector('thead')!.getBoundingClientRect().top -
    document.querySelector('.controls')!.getBoundingClientRect().bottom))).toBeLessThan(2);
});

test('responsive layouts, tap sizes and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion:'reduce' });
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:844});
    for (const route of ['/', '/menu', '/menu?view=all', '/menu?group=other-drinks', '/menu?group=food']) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBe(width);
      expect(await page.locator('main :is(a,button,input):visible').evaluateAll(nodes =>
        nodes.filter(n => n.getBoundingClientRect().width < 44 || n.getBoundingClientRect().height < 44 ||
          getComputedStyle(n).transitionDuration !== '0s').map(n => n.outerHTML))).toEqual([]);
      if (route === '/menu' && width === 390)
        expect((await page.locator('tbody tr').first().boundingBox())!.y).toBeLessThan(844 * .45);
    }
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled:false });
  test('all categories and group anchors work', async ({ page }) => {
    await page.goto('/menu');
    await expect(page.locator('tbody tr:visible')).toHaveCount(186);
    await expect(page.getByRole('table')).toHaveCount(28);
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await page.getByRole('link', {name:'Food'}).click();
    await expect(page.locator('#group-food h2')).toBeInViewport();
  });
});
