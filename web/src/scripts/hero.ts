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

type Sources = Record<'top' | 'seal', [number, string][]>;
// Smallest variant at least `css` pixels wide at the device pixel ratio (capped at 2), else the largest.
const pick = (list: [number, string][], css: number, dpr = Math.min(devicePixelRatio || 1, 2)) =>
  (list.find(([w]) => w >= css * dpr) ?? list[list.length - 1])[1];

async function photograph(stage: HTMLElement) {
  const sources: Sources = JSON.parse(stage.dataset.sources!);
  const diameter = Math.min(stage.clientWidth, stage.clientHeight) * cfg.rim;
  const slot = $('.cup-slot', stage);
  const cup = $<HTMLImageElement>('.front img', slot);
  slot.insertAdjacentHTML('afterend', `
    <img class="layer top-down" alt="" aria-hidden="true">
    <div class="paper" aria-hidden="true"></div>
    <svg class="ring" aria-hidden="true"><ellipse pathLength="1"/></svg>`);
  const top = $<HTMLImageElement>('.top-down', stage);
  const seal = $<HTMLImageElement>('.seal');
  top.src = pick(sources.top, diameter / cfg.topDiameter);
  seal.src = pick(sources.seal, diameter);
  await Promise.all([cup, top, seal, $<HTMLImageElement>('.brand-seal')].map(img => img.decode()));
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
  const nav = $('.top nav').getBoundingClientRect();
  const distance = (x: number) => Math.hypot(x - w / 2, cy - nav.top - nav.height / 2);
  return {
    w, h, x, y, side, cy, radius, header, mobile,
    navStart: distance(nav.left) - 12, navMid: distance(nav.left + nav.width / 2), navEnd: distance(nav.right) + 12,
    // Content-box left of each headline span: the caught light is positioned per span (they are word-sized).
    words: [...stage.querySelectorAll<HTMLElement>('h1 [data-d17-in]')].map(el =>
      [el, el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft) - rect.left] as const),
    target: $('.brand-seal').getBoundingClientRect(),
    corner: Math.hypot(w / 2, cy) + 1,
  };
}

function animate(stage: HTMLElement) {
  const body = document.body;
  const track = $('.track');
  const plate = $('.plate', stage).style;
  const front = $('.front', stage).style;
  const top = $('.top-down', stage).style;
  const sweep = $('.sweep', stage).style;
  const paper = $('.paper', stage).style;
  const title = $('h1', stage).style;
  const rim = $<SVGEllipseElement>('.ring ellipse', stage);
  const seal = $('.seal').style;
  const icon = $('.brand-seal').style;
  const wordmark = $('.brand > span').style;
  const copy = $('.hero-copy', stage);
  const actions = $('.hero-actions', stage);
  const details = stage.querySelectorAll<HTMLElement>('.caption,.scroll-cue,.trim');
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
    const { w, h, x, y, side, cy, radius, header, mobile, target } = view;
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
    plate.transform = `scale(${1 + .1 * push})`;
    plate.filter = `blur(${6 * push}px) brightness(${1 - .55 * move})`;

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
    front.opacity = String(1 - ramp(p, .245, .325));

    const light = ramp(p, 0, .23), band = w * .16;
    const beam = mix(-band, w + band, light) - band;
    sweep.backgroundSize = `${2 * band * side / size}px 100%`;
    sweep.backgroundPosition = `${(beam - left) * side / size}px 0`;
    sweep.opacity = String(Math.sin(Math.PI * light));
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
    rim.setAttribute('cx', String(cx));
    rim.setAttribute('cy', String(centerY));
    rim.setAttribute('rx', String(rx));
    rim.setAttribute('ry', String(ry));
    const glint = ramp(p, .195, .32);
    const trace = ramp(p, .44, .575);
    rim.style.strokeDasharray = glint < 1 ? '.075 .925' : `${trace} ${1 - trace}`;
    rim.style.strokeDashoffset = String(glint < 1 ? .45 - .43 * glint : .25);
    rim.style.opacity = String(glint < 1 ? Math.sin(Math.PI * glint) : ramp(trace, 0, .08) * (1 - mark));

    // The wipe stays centred on the crust while the opaque mark flies independently.
    paper.visibility = open > 0 ? 'visible' : 'hidden';
    const wipeRadius = mix(radius, view.corner, open);
    paper.clipPath = `circle(${wipeRadius}px at 50% ${cy}px)`;
    const shrink = 1 - (1 - flight) ** 2.6;
    const diameter = mix(2 * radius, target.width, shrink);
    const sealX = mix(w / 2, target.left + target.width / 2, flight);
    const sealY = mix(cy, target.top + target.height / 2, flight) - h * .075 * Math.sin(Math.PI * flight);
    // Size the fixed image directly so reverse playback uses the same raster as forward.
    seal.width = diameter + 'px';
    seal.transform = `translate(${sealX - diameter / 2}px,${sealY - diameter / 2}px)`;
    seal.opacity = String(flight === 1 ? 0 : mark);
    icon.opacity = String(flight === 1 ? 1 : 1 - ramp(p, .54, .6));
    wordmark.opacity = String(1 - ramp(p, .59, .65) + ramp(p, cfg.dock, .985));
    body.classList.toggle('wiping', wipeRadius > view.navStart && wipeRadius < view.navEnd);
    body.classList.toggle('light', wipeRadius >= view.navMid);
    body.classList.toggle('open', open === 1);
    body.classList.toggle('docked', flight === 1);

    fade(heading, ramp(p, .76, .89), 22);
    drinks.forEach((drink, i) => fade(drink, i === 1 ? ramp(p, .815, .96) : ramp(p, .85, 1), 32));
  }

  const ctx = gsap.context(() => {
    gsap.timeline({
      defaults: { ease: 'none' }, onUpdate: paint,
      scrollTrigger: {
        trigger: track, start: 'top top', end: () => '+=' + (track.offsetHeight - stage.offsetHeight),
        scrub: true,
        onRefresh: self => {
          view = measure(stage);
          self.animation?.progress(self.progress);
          paint();
        },
      },
    }).to(clock, { progress: 1, duration: 1 });
    ScrollTrigger.refresh();
  });
  const stopScenes = directScenes(() => track.offsetHeight - stage.offsetHeight);
  return () => { stopScenes(); ctx.revert(); };
}

async function start() {
  const body = document.body;
  const stage = document.querySelector<HTMLElement>('.stage');
  if (!stage) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  reduced.addEventListener('change', () => location.reload());
  const fallback = () => body.classList.add('static');
  if (reduced.matches) return fallback();
  try {
    // Decode once, then initialize at the current scroll position, even after a jump.
    if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
    await Promise.all([photograph(stage), document.fonts.ready]);
    const stop = animate(stage);
    body.classList.add('ready');
    addEventListener('pagehide', e => { if (!e.persisted) stop(); });
  } catch (error) {
    console.warn('Hero: using the static hero', error);
    fallback();
  }
}
void start();
