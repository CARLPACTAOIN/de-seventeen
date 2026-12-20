import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { directScenes } from './scenes';
gsap.registerPlugin(ScrollTrigger);

// Pin lengths live in home.css so the document has its final geometry before JS loads.
const cfg = {
  mobileQuery: '(max-aspect-ratio:4/5)',
  overhead: .46, sealAt: .62, open: .81, dock: .93,
  rim: .62, // overhead diameter / short side
  // Measured in the square source images, independent of viewport size.
  rimY: .184, rimX: .498, rimRx: .39, rimRy: .141,
  topDiameter: .727, topX: .493, topY: .48,
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function ramp(v: number, a: number, b: number) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;

type Sources = Record<'top' | 'seal', [number, string][]> & { soft: string };
// Smallest variant at least `css` pixels wide at the device pixel ratio (capped at 2), else the largest.
const pick = (list: [number, string][], css: number, dpr = Math.min(devicePixelRatio || 1, 2)) =>
  (list.find(([w]) => w >= css * dpr) ?? list[list.length - 1])[1];

async function photograph(stage: HTMLElement) {
  const sources: Sources = JSON.parse(stage.dataset.sources!);
  const diameter = Math.min(stage.clientWidth, stage.clientHeight) * cfg.rim;
  const slot = $('.cup-slot', stage);
  const cup = $<HTMLImageElement>('.front img', slot);
  // The out-of-focus counter and its dimming are layers that fade in: animating a filter stalls phones.
  $('.photo', stage).insertAdjacentHTML('beforeend', '<img class="plate soft" alt=""><div class="dim"></div>');
  slot.insertAdjacentHTML('afterend', `
    <img class="layer top-down" alt="" aria-hidden="true">
    <div class="paper" aria-hidden="true"></div>
    <svg class="ring" aria-hidden="true"><ellipse pathLength="1"/></svg>`);
  const top = $<HTMLImageElement>('.top-down', stage);
  const seal = $<HTMLImageElement>('.seal');
  const soft = $<HTMLImageElement>('.soft', stage);
  soft.src = sources.soft;
  top.src = pick(sources.top, diameter / cfg.topDiameter);
  seal.src = pick(sources.seal, diameter);
  await Promise.all([cup, top, seal, soft, $<HTMLImageElement>('.brand-seal')].map(img => img.decode()));
  const sweep = $('.sweep', stage).style;
  const maskCup = () => { sweep.maskImage = `url(${cup.currentSrc})`; };
  cup.addEventListener('load', maskCup);
  maskCup();
}

// Read geometry only on initialization and refresh. The slot never moves with the cup.
function measure(stage: HTMLElement) {
  const rect = stage.getBoundingClientRect();
  const slot = $('.cup-slot', stage).getBoundingClientRect();
  const w = rect.width, h = rect.height, header = $('.top').offsetHeight;
  const mobile = matchMedia(cfg.mobileQuery).matches;
  const x = slot.left - rect.left, y = slot.top - rect.top;
  const side = slot.width;
  const cy = (h + header) / 2;
  const radius = Math.min(w * cfg.rim, h * cfg.rim, h - header - 32) / 2;
  const touch = matchMedia('(pointer: coarse)').matches;
  const nav = $('.top nav').getBoundingClientRect();
  const distance = (x: number) => Math.hypot(x - w / 2, cy - nav.top - nav.height / 2);
  return {
    w, h, x, y, side, cy, radius, header, mobile, touch,
    // Phones play the scene without scrolling the page. Only when the series fills the screen: what follows stays put.
    still: touch && $('.series').offsetHeight + header >= h,
    navStart: distance(nav.left) - 12, navMid: distance(nav.left + nav.width / 2), navEnd: distance(nav.right) + 12,
    // Content-box left of each headline span: the caught light is positioned per span (they are word-sized).
    // Skipped on touch devices: repainting gradient text every frame is too slow there.
    words: touch ? [] : [...stage.querySelectorAll<HTMLElement>('h1 [data-d17-in]')].map(el =>
      [el, el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft) - rect.left] as const),
    target: $('.brand-seal').getBoundingClientRect(),
    corner: Math.hypot(w / 2, cy) + 1,
  };
}

function animate(stage: HTMLElement) {
  const body = document.body;
  const track = $('.track');
  const photo = $('.photo', stage).style;
  const soft = $('.soft', stage).style;
  const dim = $('.dim', stage).style;
  const front = $('.front', stage).style;
  const top = $('.top-down', stage).style;
  const sweep = $('.sweep', stage).style;
  const ray = $('.sweep i', stage).style;
  const paper = $('.paper', stage).style;
  const title = $('h1', stage).style;
  const rim = $<SVGEllipseElement>('.ring ellipse', stage);
  const seal = $('.seal').style;
  const icon = $('.brand-seal').style;
  const wordmark = $('.brand > span').style;
  const copy = $('.hero-copy', stage);
  const actions = $('.hero-actions', stage);
  const details = stage.querySelectorAll<HTMLElement>('.caption,.scroll-cue,.trim');
  const series = $('.series').style;
  const heading = $('.series-head');
  const drinks = document.querySelectorAll<HTMLElement>('.trio li');
  const clock = { progress: 0 };
  let view = measure(stage);

  function fade(el: HTMLElement, opacity: number, travel: number) {
    el.style.opacity = String(opacity);
    el.style.transform = opacity === 1 ? '' : `translateY(${travel * (1 - opacity)}px)`;
    el.style.visibility = opacity === 0 ? 'hidden' : '';
  }

  function paint() {
    const p = clock.progress;
    const { w, h, x, y, side, cy, radius, header, mobile, touch, still, target } = view;
    const push = ramp(p, .035, .22);
    const move = ramp(p, .09, cfg.overhead);
    const rise = ramp(p, .245, cfg.overhead);
    const blend = ramp(p, .21, .26);
    const mark = ramp(p, .54, cfg.sealAt);
    const open = ramp(p, cfg.sealAt, cfg.open);
    const flight = ramp(p, .65, cfg.dock);

    details.forEach(el => fade(el, (el.matches('.trim') ? .6 : 1) * (1 - ramp(p, 0, .07)), 0));
    fade(actions, 1 - ramp(p, .04, .125), -6);
    fade(copy, 1 - ramp(p, .065, .18), -14);
    photo.transform = `scale(${1 + .1 * push})`;
    soft.opacity = String(push);
    dim.opacity = String(.55 * move);

    // Translate and uniformly scale the print. Keep the base in frame until it recedes.
    const zoom = Math.min(side * (mobile ? 1.12 : 1.08), (h - header - 24) / .94, w * 1.05);
    const size = mix(side, zoom, push);
    const cx = mix(x + cfg.rimX * side, w / 2, move);
    const startY = y + cfg.rimY * side;
    const safeY = Math.min(h - 10 - (.98 - cfg.rimY) * size,
      Math.max(header + 10 + cfg.rimRy * size, startY - (mobile ? .04 * h : 0)));
    const centerY = mix(mix(startY, safeY, push), cy, rise);
    const left = cx - cfg.rimX * size;
    front.transform = p === 0 ? '' : `translate(${left - x}px,${centerY - cfg.rimY * size - y}px) scale(${size / side})`;
    const solid = 1 - ramp(p, .245, .325);
    front.opacity = String(solid);
    front.visibility = solid ? '' : 'hidden';

    const light = ramp(p, 0, .23), band = w * .16;
    const beam = mix(-band, w + band, light) - band;
    const lit = !touch && light > 0 && light < 1; // a masked layer over the cup: too slow on phones
    sweep.visibility = lit ? '' : 'hidden';
    if (lit) {
      ray.width = 2 * band + 'px';
      ray.transform = `translateX(${(beam - left) * side / size}px) scaleX(${side / size})`;
      sweep.opacity = String(Math.sin(Math.PI * light));
    }
    title.setProperty('--band', `${2 * band}px`);
    for (const [el, left] of view.words) el.style.setProperty('--beam', `${beam - left}px`);

    // Match the two stills at the same ellipse. Only the overhead surface opens.
    const rx = mix(cfg.rimRx * size, radius, rise);
    const ry = mix(cfg.rimRy * size, radius, rise);
    const width = 2 * rx / cfg.topDiameter, height = 2 * ry / cfg.topDiameter;
    const surface = 2 * radius / cfg.topDiameter;
    top.width = surface + 'px';
    top.transform = `translate(${cx - cfg.topX * width}px,${centerY - cfg.topY * height}px) scale(${rx / radius},${ry / radius})`;
    top.opacity = String(blend * (1 - mark));
    const glint = ramp(p, .195, .32);
    const trace = ramp(p, .44, .575);
    // Vector strokes are redrawn every frame, so phones only get the ring around the resting crust.
    const ring = glint < 1 ? (touch ? 0 : Math.sin(Math.PI * glint)) : ramp(trace, 0, .08) * (1 - mark);
    rim.style.opacity = String(ring);
    if (ring) {
      rim.setAttribute('cx', String(cx));
      rim.setAttribute('cy', String(centerY));
      rim.setAttribute('rx', String(rx));
      rim.setAttribute('ry', String(ry));
      rim.style.strokeDasharray = glint < 1 ? '.075 .925' : `${trace} ${1 - trace}`;
      rim.style.strokeDashoffset = String(glint < 1 ? .45 - .43 * glint : .25);
    }

    // The wipe stays centred on the crust while the opaque mark flies independently.
    paper.visibility = open > 0 ? 'visible' : 'hidden';
    const wipeRadius = mix(radius, view.corner, open);
    paper.clipPath = `circle(${wipeRadius}px at 50% ${cy}px)`;
    const shrink = 1 - (1 - flight) ** 2.6;
    const diameter = mix(2 * radius, target.width, shrink);
    const sealX = mix(w / 2, target.left + target.width / 2, flight);
    const sealY = mix(cy, target.top + target.height / 2, flight) - h * .075 * Math.sin(Math.PI * flight);
    // Resize only when the mark has halved, and scale in between: a new size every frame forces layout, while one
    // size all the way down would alias. The step depends on the diameter alone, so reverse matches forward.
    const raster = 2 * radius / 2 ** Math.floor(Math.log2(2 * radius / diameter) + 1e-6);
    seal.width = raster + 'px';
    seal.transform = `translate(${sealX - diameter / 2}px,${sealY - diameter / 2}px) scale(${diameter / raster})`;
    seal.opacity = String(flight === 1 ? 0 : mark);
    icon.opacity = String(flight === 1 ? 1 : 1 - ramp(p, .54, .6));
    wordmark.opacity = String(1 - ramp(p, .59, .65) + ramp(p, cfg.dock, .985));
    body.classList.toggle('wiping', wipeRadius > view.navStart && wipeRadius < view.navEnd);
    body.classList.toggle('light', wipeRadius >= view.navMid);
    // `open` restacks the page and drops the layers; on phones that waits until nothing moves.
    body.classList.toggle('open', still ? p > .995 : open === 1);
    body.classList.toggle('docked', flight === 1);

    fade(heading, ramp(p, .76, .89), 22);
    drinks.forEach((drink, i) => fade(drink, i === 1 ? ramp(p, .815, .96) : ramp(p, .85, 1), 32));
  }

  // Draw a scene position while the page stands still at `from`; null hands back to the scroll position.
  const pin = () => track.offsetHeight - stage.offsetHeight;
  let from: number | null = null, length = 1;
  function show(top: number | null) {
    if (top === null) {
      from = null;
      series.transform = series.willChange = '';
      return;
    }
    if (from === null) { from = scrollY; length = pin(); series.willChange = 'transform'; }
    series.transform = `translateY(${from - top}px)`;
    clock.progress = top / length;
    paint();
  }

  const ctx = gsap.context(() => {
    const read = (self: ScrollTrigger) => { clock.progress = self.progress; paint(); };
    ScrollTrigger.create({
      trigger: track, start: 'top top', end: () => '+=' + pin(),
      onUpdate: read,
      onRefresh: self => {
        view = measure(stage);
        if (from === null) read(self); else paint();
      },
    });
    ScrollTrigger.refresh();
  });
  const stopScenes = directScenes(pin, { active: () => view.still, show });
  if (new URLSearchParams(location.search).has('fps')) {
    void import('./fps').then(m => m.watch(() => clock.progress, () => view.still ? 'still' : 'scroll'));
  }
  return () => { stopScenes(); ctx.revert(); };
}

async function start() {
  const body = document.body;
  const stage = document.querySelector<HTMLElement>('.stage');
  if (!stage) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  reduced.addEventListener('change', () => location.reload());
  const fallback = () => body.classList.add('static');
  if (reduced.matches) {
    fallback();
    return offer(stage);
  }
  await play(stage);
}

// Reduced motion (on Windows: "Animation effects" off) gets the still hero. The scene stays one deliberate click away.
function offer(stage: HTMLElement) {
  const button = $<HTMLButtonElement>('.play-scene', stage);
  button.hidden = false;
  button.addEventListener('click', async () => {
    button.disabled = true;
    scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.replace('static', 'play');
    if (await play(stage)) $<HTMLAnchorElement>('.hero-actions a[href="#series"]', stage).click();
    button.hidden = true;
  }, { once: true });
}

// Someone may already be scrolling a page that loaded slowly. Between the hero and the series the still version is on
// screen, so switch only where both versions look the same. A restored position is moved to a rest by scenes.ts.
function settled(stage: HTMLElement) {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (navigation && navigation.type !== 'navigate') return;
  const pin = () => $('.track').offsetHeight - stage.offsetHeight;
  const still = () => scrollY <= 1 || scrollY >= pin() - 1;
  if (still()) return;
  return new Promise<void>(resolve => addEventListener('scroll', function check() {
    if (!still()) return;
    removeEventListener('scroll', check);
    resolve();
  }, { passive: true }));
}

async function play(stage: HTMLElement) {
  const body = document.body;
  try {
    // Decode once, then initialize at the current scroll position, even after a jump.
    // The cup comes first; the rest of the page's images need not hold the scene up.
    await $<HTMLImageElement>('.cup-slot .front img', stage).decode();
    await Promise.all([photograph(stage), document.fonts.ready]);
    await settled(stage);
    const stop = animate(stage);
    body.classList.add('ready');
    // Decode the series photos now, not in the middle of the scene that reveals them.
    for (const img of document.querySelectorAll<HTMLImageElement>('.trio img')) {
      img.loading = 'eager';
      img.decode().catch(() => {});
    }
    addEventListener('pagehide', e => { if (!e.persisted) stop(); });
    return true;
  } catch (error) {
    console.warn('Hero: using the static hero', error);
    body.classList.remove('play');
    body.classList.add('static');
    return false;
  }
}
void start();
