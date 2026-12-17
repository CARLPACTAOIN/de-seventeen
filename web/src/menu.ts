import { groups } from './menu-groups';

const query = document.querySelector<HTMLInputElement>('#query')!;
const clear = document.querySelector<HTMLButtonElement>('.search button')!;
const status = document.querySelector<HTMLElement>('[role=status]')!;
const empty = document.querySelector<HTMLElement>('#empty')!;
const results = document.querySelector<HTMLElement>('#results')!;
const controls = document.querySelector<HTMLElement>('.controls')!;
const header = document.querySelector<HTMLElement>('.top')!;
const tabs = controls.querySelectorAll<HTMLAnchorElement>('[data-group]');
const bars = controls.querySelectorAll<HTMLElement>('[data-for]');
const normalize = (text: string) => text.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const categories = [...results.querySelectorAll('article')].map(block => {
  const title = block.querySelector('h3')!.textContent;
  const legacy = block.dataset.legacy!;
  const alias = block.id === 'vietnamese-egg-brulee-series' ? 'creme brulee' : '';
  const rows = [...block.querySelectorAll('tbody tr')].map(row => ({
    row: row as HTMLTableRowElement,
    terms: [title, legacy, alias, row.querySelector('.name')!.textContent, row.querySelector('small')?.textContent ?? ''].map(normalize),
  }));
  return { block, legacy, rows };
});

let group = groups[0];
let chip = group.chips[0];
let all = false;
let returnY = 0;
let timer = 0;

function render() {
  const term = normalize(query.value);
  results.classList.toggle('searching', !!term);
  results.classList.toggle('filtered', !all);
  clear.hidden = !query.value;
  for (const tab of tabs) {
    if (tab.dataset.group === (all ? 'all' : group.id)) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  for (const bar of bars) {
    bar.hidden = all || bar.dataset.for !== group.id;
    for (const link of bar.querySelectorAll<HTMLAnchorElement>('a')) {
      if (link.dataset.sub === chip.id) {
        link.setAttribute('aria-current', 'page');
        if (!bar.hidden && (link.offsetLeft < bar.scrollLeft || link.offsetLeft + link.offsetWidth > bar.scrollLeft + bar.clientWidth))
          bar.scrollLeft = link.offsetLeft - 8;
      } else link.removeAttribute('aria-current');
    }
  }
  let count = 0;
  for (const { block, rows } of categories) {
    const before = count;
    for (const { row, terms } of rows) {
      row.hidden = term ? !terms.some(t => t.includes(term)) : !all && !chip.categories.includes(block.id);
      if (!row.hidden) count++;
    }
    block.hidden = count === before;
  }
  status.textContent = count + ' items';
  empty.hidden = count !== 0;
  empty.querySelector('span')!.textContent = query.value;
}

function urlForView() {
  const params = new URLSearchParams(all ? { view: 'all' } : { group: group.id, sub: chip.id });
  if (query.value) params.set('q', query.value);
  return '?' + params;
}

function restore() {
  clearTimeout(timer);
  timer = 0;
  const params = new URLSearchParams(location.search);
  const hash = location.hash.slice(1);
  const legacyHash = hash.startsWith('group-');
  const slug = legacyHash ? hash.slice(6) : params.get('group');
  const target = categories.find(c => c.block.id === hash || c.block.id === params.get('cat')) ??
    (legacyHash || !groups.some(g => g.id === slug) ? categories.find(c => c.legacy === slug) : undefined);
  group = (target ? groups.find(g => g.chips.some(s => s.categories.includes(target.block.id))) :
    groups.find(g => g.id === slug)) ?? groups[0];
  chip = group.chips.find(s => target ? s.categories.includes(target.block.id) : s.id === params.get('sub')) ?? group.chips[0];
  all = !target && params.get('view') === 'all';
  query.value = target ? '' : params.get('q') ?? '';
  returnY = history.state?.returnY ?? 0;
  render();
  measure();
  if (target) {
    history.replaceState(null, '', urlForView());
    target.block.scrollIntoView();
  }
}

function measure() {
  const root = document.documentElement.style;
  root.setProperty('--header-height', header.offsetHeight + 'px');
  root.setProperty('--bar-height', controls.offsetHeight + 'px');
}
const observer = new ResizeObserver(measure);
observer.observe(header);
observer.observe(controls);

for (const tab of tabs) if (tab.dataset.group !== 'all') tab.href = '?group=' + tab.dataset.group;
for (const link of document.querySelectorAll<HTMLAnchorElement>('.controls a, #empty a')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    if (timer) saveSearch();
    const pinned = controls.getBoundingClientRect().top <= header.offsetHeight;
    history.pushState(null, '', link.href);
    restore();
    if (pinned) scrollTo(0, document.querySelector<HTMLElement>('.intro')!.offsetHeight);
  });
}

function saveSearch() {
  clearTimeout(timer);
  timer = 0;
  history.replaceState({ returnY }, '', urlForView());
}
function search() {
  const starting = clear.hidden;
  if (starting) returnY = scrollY;
  render();
  clearTimeout(timer);
  if (query.value) {
    timer = window.setTimeout(saveSearch, 180);
    if (starting) scrollTo(0, 0);
  } else {
    saveSearch();
    scrollTo(0, returnY);
  }
}
function reset() {
  query.value = '';
  query.focus({ preventScroll: true });
  search();
}
clear.addEventListener('click', reset);
empty.querySelector('button')!.addEventListener('click', reset);
query.addEventListener('input', search);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && query.value) {
    event.preventDefault();
    reset();
  }
});
window.addEventListener('popstate', restore);
query.disabled = false;
restore();
