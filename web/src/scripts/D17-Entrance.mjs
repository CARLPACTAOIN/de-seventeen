// De Seventeen — optional first-paint motion on dedicated inner elements.
// Call synchronously at mount, before paint. Base CSS is the complete resting hero.
// The returned function safely removes only this entrance's effects.
const played = new WeakSet();
const noop = () => {};
const glide = 'cubic-bezier(.165,.84,.44,1)';
const soft = 'cubic-bezier(.42,0,.58,1)';

export function startEntrance(root, { skip = false, compact } = {}) {
  if (!root?.isConnected) return noop;
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  if (!win || played.has(doc)) return noop;
  played.add(doc);

  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const nav = win.performance?.getEntriesByType?.('navigation')?.[0];
  if (skip || reduced.matches || doc.hidden || win.location.hash ||
      Math.abs(win.scrollY) > 1 || nav?.type === 'back_forward' ||
      !win.Element?.prototype.animate || root.contains(doc.activeElement)) return noop;

  const phone = compact ?? win.matchMedia('(max-width: 800px), (max-aspect-ratio: 4/5)').matches;
  const rate = phone ? .81 : 1;
  const running = [];
  const events = new win.AbortController();
  let stopped = false;
  function finish() {
    if (stopped) return;
    stopped = true;
    events.abort();
    for (const effect of running) effect.cancel();
    running.length = 0;
  }
  function animate(part, frames, from, to, easing = glide) {
    for (const el of root.querySelectorAll('[data-d17-in="' + part + '"]')) {
      const effect = el.animate(frames, {
        delay: rate * from,
        duration: rate * (to - from),
        easing, fill: 'backwards'
      });
      running.push(effect);
    }
  }
  function lift(part, pixels, start, end) {
    animate(part, [
      { opacity: 0, transform: 'translateY(' + pixels + 'px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], start, end);
  }
  try {
    const opts = { passive: true, capture: true, signal: events.signal };
    for (const event of ['wheel', 'scroll', 'pointerdown', 'touchstart',
                         'focusin', 'keydown', 'pagehide', 'hashchange', 'resize']) {
      win.addEventListener(event, finish, opts);
    }
    doc.addEventListener('visibilitychange', finish, opts);
    reduced.addEventListener('change', finish, opts);

    // The outer hero and ScrollTrigger transforms remain untouched.
    animate('scene', [
      { transform: phone ? 'scale(1.023)' : 'scale(1.046)' },
      { transform: 'scale(1)' }
    ], 0, 1500);
    animate('shade', [
      { opacity: 1, transform: 'translateX(0)' },
      { opacity: 0, transform: 'translateX(28%)' }
    ], 0, 1250, soft);
    animate('rule', [{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}], 0, 960);
    lift('location', 7, 75, 470);
    animate('line', [
      { opacity: 0, transform: 'translateY(84%)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], 115, 910);

    // The soft edge reveals the whole italic word without splitting its letters.
    if (win.CSS?.supports?.('mask-image', 'linear-gradient(black,transparent)')) {
      const common = {
        maskImage: 'linear-gradient(100deg, #000 37%, transparent 63%)',
        maskSize: '300% 100%', maskRepeat: 'no-repeat'
      };
      animate('name', [
        { ...common, maskPosition: '100% 0%', transform: 'translateY(.2em)' },
        { ...common, maskPosition: '0% 0%', transform: 'translateY(0)' }
      ], 265, 1060, soft);
    } else {
      lift('name', 12, 265, 970);
    }
    lift('actions', 12, 560, 1080);
    lift('detail', 8, 750, 1240);

    // The glint follows the top half of the rim. Its parent is a rim-sized box.
    const path = Array.from({ length: 21 }, (_, i) => {
      const p = i / 20;
      const angle = -2.88 + p * 2.56;
      return {
        offset: p, opacity: .85 * Math.sin(p * Math.PI),
        transform: 'translate(' + (49 * Math.cos(angle)) + '%, ' +
          (49 * Math.sin(angle)) + '%)'
      };
    });
    animate('glint', path, 540, 1470, 'linear');
    if (running.length) {
      Promise.allSettled(running.map(a => a.finished)).then(finish);
    } else finish();
  } catch (error) {
    finish();
    console.warn('D17 entrance skipped', error);
  }
  return finish;
}
