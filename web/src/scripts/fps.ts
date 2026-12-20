// Diagnostic, loaded only with ?fps in the address: frame pacing per phase of the last hero scene, shown on the page.
const phases: [string, number, number][] = [['Cup zoom', 0, .245], ['Turn to top view', .245, .46], ['Pause on crust', .46, .54],
  ['Logo + cream opens', .54, .81], ['Logo flies + series', .81, 1]];

export function watch(progress: () => number, mode: () => string) {
  const panel = document.createElement('pre');
  panel.style.cssText = 'position:fixed;z-index:99;left:8px;bottom:8px;margin:0;padding:10px;background:#000;color:#fff;font:12px/1.5 monospace;pointer-events:none';
  panel.textContent = 'fps test: swipe up once';
  document.body.append(panel);
  let gaps: [number, number][] = [], before = performance.now(), last = progress(), still = 0;
  requestAnimationFrame(function tick(now) {
    const p = progress();
    if (p !== last) { gaps.push([now - before, (p + last) / 2]); still = 0; }
    else if (gaps.length > 20 && ++still === 20) {
      panel.textContent = phases.map(([name, a, b]) => {
        const g = gaps.filter(([, p]) => p >= a && p < b).map(([ms]) => ms);
        return name.padEnd(20) + (g.length ? `${Math.round(1000 * g.length / g.reduce((x, y) => x + y))} fps, worst ${Math.round(Math.max(...g))} ms` : '-');
      }).join('\n') + `\n${mode()} ${innerWidth}x${innerHeight}@${devicePixelRatio} ${navigator.userAgent.match(/(Version|CriOS|FxiOS)\/[\d.]+/)?.[0] ?? ''}`;
      gaps = [];
    }
    before = now; last = p;
    requestAnimationFrame(tick);
  });
}
