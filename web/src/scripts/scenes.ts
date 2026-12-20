import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Scene controller for the pinned hero. The scroll range 0..pin has two resting states: the hero (0) and the
// Egg Brûlée series (1). A deliberate wheel, touch or key gesture plays the scroll position from one to the other;
// the choreography still reads scroll, so anchors, reloads and the scrollbar keep working. Below the pin, scrolling
// is native. Anything that still leaves the page between rests (scrollbar, touch momentum) is completed when it stops.
const tune = {
  forward: 3.1, back: 2.3, compact: .85, // seconds for the full move; factor on portrait screens
  hurry: 1.9,        // playback rate after a second gesture in the same direction
  nudge: 10,         // px of wheel travel that counts as deliberate
  swipe: 12,         // px of finger travel that counts as deliberate
  pause: 140,        // ms without wheel events that ends a gesture
  carry: 250,        // ms after an arrival before sustained (not decaying) input scrolls on
};
const rest = 1.5; // px tolerance around a resting position

// Linger on the crust and the seal in the middle of the scene (about 60% of the cruising speed).
const linger = (p: number) => p + .06 * Math.sin(2 * Math.PI * p);
// Pause on the overhead crust, before the seal appears. `share` is the pause relative to the rest of the scene;
// the rim highlight keeps drawing slowly, so it reads as a held breath rather than a freeze.
const pause = { at: .485, share: .37, width: .015 };
function dwell(t: number) {
  if (t <= 0 || t >= 1) return t;
  const time = (p: number) => (p + pause.share / (1 + Math.exp((pause.at - p) / pause.width))) / (1 + pause.share);
  let low = 0, high = 1;
  for (let i = 0; i < 20; i++) { const mid = (low + high) / 2; if (time(mid) < t) low = mid; else high = mid; }
  return (low + high) / 2;
}
const playhead = (t: number) => linger(dwell(cruise(t)));

type Scene = 0 | 1;

// Quick to respond, soft arrival.
function cruise(t: number, a = .07, b = .34) {
  const v = 1 / (1 - a / 2 - b / 2);
  if (t < a) return v * t * t / (2 * a);
  if (t > 1 - b) return 1 - v * (1 - t) ** 2 / (2 * b);
  return v * (t - a / 2);
}

// Phones: scrolling the page from script on every frame stutters in iOS Safari. There the scene is drawn directly at a
// virtual position while the page stands still, and the real scroll position moves once, at the end.
export type Virtual = { active: () => boolean; show: (top: number | null) => void };

export function directScenes(pin: () => number, virtual: Virtual) {
  const root = document.documentElement;
  const compact = matchMedia('(max-aspect-ratio:4/5)');
  const events = new AbortController();
  const { signal } = events;
  let tween: gsap.core.Tween | null = null;
  let goal: Scene = 0;
  let touching = false;

  // One wheel burst or key press. `used`: it already played a scene or was stopped at a rest.
  // `native`: it has been scrolling content, so it may reach the series but not continue into the hero scene.
  const gesture = { dir: 0, at: -1e9, level: 0, peak: 0, travel: 0, used: false, native: false, arrived: 0, arrivedLevel: 0 };
  let nativeUntil = 0; // until when a native scroll can still be the result of a wheel or arrow key

  let drawn: number | null = null; // the virtual position, while one is in use
  let base = 0;                    // where the page really stands meanwhile
  const y = () => drawn ?? window.scrollY;
  let written = 0;
  const put = (top: number) => {
    if (drawn !== null) { drawn = top; virtual.show(top); return; }
    window.scrollTo({ top, behavior: 'instant' }); written = y(); ScrollTrigger.update();
  };
  const between = () => y() > rest && y() < pin() - rest;

  // Hand the virtual position over to the real scroll position, in one frame.
  function commit() {
    if (drawn === null) return;
    const top = drawn;
    drawn = null;
    virtual.show(null);
    put(top);
    last = y();
  }

  function halt() { tween?.kill(); tween = null; commit(); }

  function arrive() {
    gesture.arrived = performance.now();
    gesture.arrivedLevel = gesture.level;
  }

  function go(scene: Scene, done?: () => void) {
    tween?.kill();
    if (drawn === null && virtual.active()) drawn = base = window.scrollY;
    goal = scene;
    const from = y() / pin();
    const distance = Math.abs(scene - from);
    const clock = { p: from };
    const full = (scene ? tune.forward : tune.back) * (compact.matches ? tune.compact : 1);
    tween = gsap.to(clock, {
      p: scene,
      duration: distance < .02 ? .15 : Math.max(.45, full * distance),
      ease: distance > .95 ? playhead : 'sine.inOut',
      onUpdate: () => put(clock.p * pin()),
      onComplete: () => { tween = null; put(scene * pin()); commit(); arrive(); listen(); done?.(); },
    });
  }

  // A new gesture during a move: opposite turns it around from where it is, same direction speeds it up.
  function steer(scene: Scene) {
    if (scene === goal) tween?.timeScale(tune.hurry);
    else go(scene);
  }

  // Stop an upward gesture at the series instead of letting it run through the hero scene.
  function hold() {
    gesture.used = true;
    put(pin());
    arrive();
  }

  // ---- wheel and trackpad ----
  function track(e: WheelEvent, delta: number) {
    const size = Math.abs(delta), dir = Math.sign(delta);
    // Inertia only decays, so a clear rise after a decay is a new push even without a pause.
    const push = gesture.level < gesture.peak * .5 && size > gesture.level * 1.8 && size > 12;
    if (e.timeStamp - gesture.at > tune.pause || dir !== gesture.dir || push) {
      Object.assign(gesture, { dir, level: size, peak: size, travel: 0, used: false, native: false });
    }
    gesture.level += (size - gesture.level) * .35;
    gesture.peak = Math.max(gesture.peak, gesture.level);
    gesture.at = e.timeStamp;
    gesture.travel += size;
    // Still pushing well after the arrival: this is intent, not inertia.
    if (gesture.used && !tween && size > 4 && performance.now() - gesture.arrived > tune.carry &&
        size >= gesture.arrivedLevel * .8) gesture.used = gesture.native = false;
  }

  function onWheel(e: WheelEvent) {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const delta = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1);
    track(e, delta);
    const down = delta > 0, at = y(), end = pin();
    const stop = () => { if (e.cancelable) e.preventDefault(); };
    const deliberate = !gesture.used && gesture.travel >= tune.nudge;

    if (tween) {
      stop();
      if (!e.cancelable) nativeUntil = performance.now() + 400;
      if (deliberate) { gesture.used = true; steer(down ? 1 : 0); }
    } else if (gesture.used && (down ? at >= end - rest : at <= end + rest)) {
      stop(); // the tail of the gesture that brought us here
      if (!e.cancelable) nativeUntil = performance.now() + 400; // keep catching what we cannot prevent
    } else if (down ? at < end - rest : at > rest && at <= end + rest) {
      stop();
      if (!down && gesture.native) hold();
      else if (deliberate) { gesture.used = true; go(down ? 1 : 0); }
    } else {
      gesture.native = true;
      nativeUntil = performance.now() + 400;
      if (!down && at > end && at + delta < end && e.cancelable) { stop(); hold(); }
    }
  }

  // ---- touch ----
  let finger: { x: number; y: number; mine: boolean } | null = null;

  function onTouchStart(e: TouchEvent) {
    touching = true;
    nativeUntil = 0;
    const t = e.touches?.[0];
    finger = t && e.touches.length === 1 && (visualViewport?.scale ?? 1) <= 1.01
      ? { x: t.clientX, y: t.clientY, mine: !!tween } : null;
  }

  function onTouchMove(e: TouchEvent) {
    if (!finger) return;
    if (e.touches.length > 1) { finger = null; return; }
    const t = e.touches[0];
    const moved = finger.y - t.clientY; // > 0 scrolls down
    if (!finger.mine) {
      if (!moved) return;
      const down = moved > 0, at = y(), end = pin();
      const enters = down ? at < end - rest : at > rest && at <= end + rest;
      // Decided once, on the first move: the browser only lets us own a pan from its start.
      if (!enters || !e.cancelable || Math.abs(t.clientX - finger.x) > Math.abs(moved)) { finger = null; return; }
      finger.mine = true;
    }
    if (e.cancelable) e.preventDefault();
    if (Math.abs(moved) < tune.swipe) return;
    const scene: Scene = moved > 0 ? 1 : 0;
    if (tween) {
      if (scene !== goal) go(scene);
      else if (!acted) tween.timeScale(tune.hurry);
    } else if (!acted) go(scene);
    acted = true;
    finger.x = t.clientX; finger.y = t.clientY;
  }
  let acted = false; // this touch already played a scene

  function onTouchEnd(e: TouchEvent) {
    touching = e.touches?.length > 0;
    if (touching) return;
    finger = null;
    acted = false;
    settleSoon();
  }

  // ---- keyboard ----
  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement;
    if (target.closest('input,textarea,select,[contenteditable]') || (e.key === ' ' && target.closest('button'))) return;
    if (e.key === 'Home' || e.key === 'End') { halt(); nativeUntil = 0; return; }
    const page = innerHeight * .875;
    const step = ({ ArrowDown: 40, ArrowUp: -40, PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page } as
      Record<string, number>)[e.key];
    if (!step) return;
    const down = step > 0, at = y(), end = pin();
    if (!e.repeat) gesture.used = false;
    if (tween) {
      e.preventDefault();
      if (!e.repeat) { gesture.used = true; steer(down ? 1 : 0); }
    } else if (down ? at < end - rest : at > rest && at <= end + rest) {
      e.preventDefault();
      if (!e.repeat) { gesture.used = true; go(down ? 1 : 0); }
    } else if (!down && at > end && at + step < end) {
      e.preventDefault();
      gesture.used = true;
      go(1); // from below: land on the series first
    } else nativeUntil = performance.now() + 400;
  }

  // ---- everything native: catch overshoot, finish what is left between rests ----
  let last = y(), heading = 1, timer = 0;

  function onScroll() {
    if (drawn !== null) {
      if (Math.abs(window.scrollY - base) <= 2) return;
      // Something else moved the page (an anchor, find in page): it wins.
      tween?.kill(); tween = null; drawn = null;
      virtual.show(null);
      ScrollTrigger.update();
    }
    const at = y(), end = pin();
    if (at !== last) heading = at > last ? 1 : -1;
    const crossed = last >= end - rest && at < end - rest;
    last = at;
    listen();
    // Something else moved the page mid-move (an anchor, find in page, focus): it wins.
    if (tween && !touching && Math.abs(at - written) > 2 && performance.now() > nativeUntil) halt();
    if (tween) return;
    if (crossed && performance.now() < nativeUntil) { hold(); last = y(); return; }
    if (!('onscrollend' in window)) settleSoon();
  }

  function settle() {
    if (!tween && !touching && between()) go(heading > 0 ? 1 : 0);
  }
  function settleSoon() {
    clearTimeout(timer);
    timer = window.setTimeout(settle, 140);
  }

  // Blocking listeners exist only near the pin, so the rest of the page keeps compositor scrolling.
  let near = false;
  function listen() {
    const now = y() < pin() + innerHeight;
    if (now === near) return;
    near = now;
    const change = near ? window.addEventListener : window.removeEventListener;
    change.call(window, 'wheel', onWheel as EventListener, { passive: false });
    change.call(window, 'touchmove', onTouchMove as EventListener, { passive: false });
  }

  // In-page links to the series play the scene; the history entry keeps Back working.
  function onClick(e: MouseEvent) {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href="#series"]');
    if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || y() > pin()) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    go(1, () => {
      // Keep the keyboard position where a native jump would put it.
      const section = document.querySelector<HTMLElement>(link.hash)!;
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
    });
  }

  const passive = { passive: true, signal };
  addEventListener('touchstart', onTouchStart, passive);
  addEventListener('touchend', onTouchEnd, passive);
  addEventListener('touchcancel', onTouchEnd, passive);
  addEventListener('scroll', onScroll, passive);
  addEventListener('scrollend', settle, passive);
  addEventListener('keydown', onKey, { signal });
  document.addEventListener('click', onClick, { signal });
  addEventListener('popstate', () => { halt(); nativeUntil = 0; }, { signal });
  // A press on the scrollbar takes over from a running move.
  addEventListener('pointerdown', e => { nativeUntil = 0; if (e.clientX >= root.clientWidth) halt(); }, passive);

  // Resizing changes the pin: a page resting on the series stays there.
  let before = pin();
  const onRefresh = () => {
    const end = pin();
    if (end !== before && !tween && Math.abs(last - before) <= rest) put(end);
    before = end;
    last = y();
    listen();
    settleSoon();
  };
  ScrollTrigger.addEventListener('refresh', onRefresh);

  // Opened between rests: a restored position goes straight to the nearest one, an early scroll is completed.
  const restored = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type !== 'navigate';
  if (between()) {
    if (restored) put(y() < pin() / 2 ? 0 : pin());
    else go(1);
  }
  last = y();
  listen();

  return () => {
    halt();
    clearTimeout(timer);
    events.abort();
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchmove', onTouchMove);
  };
}
