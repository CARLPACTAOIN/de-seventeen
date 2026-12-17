# Task 004: Phase 6, motion prototypes E2–E4

## Objective
Three isolated, throwaway prototypes of the signature motion moments, each with 2–3 variants the user can compare side by side. Judged on rendered evidence (screenshots at checkpoints, fps under throttle), not on code.

## Read first
`AGENTS.md`, `docs/motion-design.md` (tokens + rules, binding), `docs/creative-direction.md` ("Torched", palette, Avoid), `docs/technical-architecture.md` ("Ownership": one loop, one scroll listener). Reference implementation of the current hero: `web/src/scripts/hero.ts` + `web/src/styles/home.css` (read only).

## Files you own
`experiments/e02-motion/**` only. Copy assets from `web/src/assets/hero/` (never edit or move them).

## Stack
Vite + TypeScript strict + gsap 3.15.1 (ScrollTrigger). No React, no three. Fonts: `@fontsource-variable/bodoni-moda` + `@fontsource-variable/jost` (Bodoni only at ≥ 28 px). Node 22. Pages: `index.html` (links + one-line description of each variant), `hinge.html`, `torch.html`, `type.html`. Each page takes `?v=a|b|c` and shows a small fixed variant switcher (bottom-right, Jost 14 px, text links, not pills). All tunable values for a page in one commented config object at the top of its module.

## E2 — Dark → cream hinge (`hinge.html`)
Context: the end of the hero. The top-down crust has match-cut into the seal (ring + seal at stage centre, as in `hero.ts` at progress ≈ .74). Build only this moment: a pinned 200svh section that starts on the seal over Roast Black #171411 (counter plate dimmed behind it) and ends on Vanilla Cream #FAF6F0 with the seal docked into a nav logo (top-left), followed by a cream editorial block (the "Egg Brûlée Series" heading + 3 trio images, static).
- **a (baseline):** what ships now: background colour tween + plate fade, then dock.
- **b "Parchment opens":** the seal's cream interior (parchment, `sealInner` = .934 of the seal side) expands as a circle `clip-path` from its exact on-screen radius to cover the viewport; the espresso ring rides the expanding edge and thins out (stroke → 0) as it passes the viewport corners; the seal print fades as the parchment grows; then dock. Edge gets the paper grain (no blur halo).
- **c "Cooling":** colour temperature tells it: background goes Roast → a warm brûlée amber glow centred on the seal (radial, `--amber #D98A2E` at ≤ 35% mixed into roast) → Oat Milk #EFE2D2 → Vanilla Cream, as one continuous scrubbed gradient (not three crossfades). The plate desaturates and lifts as it fades. Then dock.
All: scrubbed (`scrub: .6`), fully reversible, `ease.inOut` from the tokens. Text contrast ≥ 4.5:1 at every scrubbed frame where text is visible (the nav must stay legible: switch its colour at the luminance crossover, not at a fixed progress).

## E3 — Torch reveal (`torch.html`)
The single signature reveal on the site. Applied to: the cream "The Egg Brûlée Series" heading (Bodoni, ~ clamp(52px, 7.4vw, 128px)) and the three trio images below it. Triggered once when 35% visible (not scrubbed), replays only on reload. Heading first, then images with `stagger` ≈ 120 ms. Reserved final size, zero CLS; text never visible above/outside its mask before the reveal.
- **a "Wipe":** a left-to-right mask with a grain-edged leading edge (noise-displaced, not a straight line, ~24–40 px ragged band). The band glows amber (#D98A2E → #FFD08A core) like hot sugar; behind the edge the type starts warm amber and cools to its final Roast colour over ~500 ms. Timing `ease.torch` (power3.in into expo.out), total ≈ 900 ms per element.
- **b "Nozzle":** the reveal grows radially from one point (heading: left baseline; images: the crust top), with the same amber, grainy rim and the same cool-down tint behind it.
Implementation: your choice of CSS `mask-image` with an animated gradient + a pre-rendered noise texture, an SVG mask with `feTurbulence`/`feDisplacementMap`, or a small 2D canvas. Pick by measured cost on mobile; report which and why. No per-frame layout reads.
Reduced motion: opacity fade ≤ 200 ms, no wipe.

## E4 — Type × object (`type.html`)
The hero's opening (progress 0 → .3): headline "Meet me at Seventeen." between the counter plate and the matcha cup cutout, cup rim overlapping the "t" (as shipped), push-in and the single torch light sweep. Copy the framing and layer logic from `hero.ts` (push-in only; stop at .3, then unpin).
- **a "Depth":** the headline gets its own depth: during push-in it moves at ~0.6× the cup's parallax and scales slightly less, so letters visibly slide behind the cup's silhouette (the cup cutout occludes them; the plate keeps blurring behind). The headline fades only after it is mostly behind the cup.
- **b "Caught light":** the existing sweep (amber highlight crossing the cup) continues across the headline: letters under the sweep band catch a warm amber highlight (gradient `background-clip: text` driven by the same `sweep` state), the band edges grainy, never a rainbow or neon look.
Both must keep the headline real, selectable HTML text, contrast ≥ 4.5:1 against the dark plate at rest.

## Rules (all pages)
One loop (gsap.ticker), ScrollTrigger the only scroll listener, `gsap.context()` + revert on `pagehide`. Readiness gate: fonts + images decoded before timelines start; reload mid-scroll initializes at current progress. `prefers-reduced-motion`: no scrubbed animation (static end state + the content), fades ≤ 200 ms. No horizontal overflow at 360 px. Machine is weak: run one browser at a time.

## Evidence harness (`shoot.mjs`, Playwright, against `vite preview` on port 4174)
For each page × variant × viewport (390×844, 1440×900): screenshots at checkpoints (hinge/type: progress 0, .25, .5, .75, 1; torch: before trigger, +300 ms, +600 ms, end). Also: one fps sample per variant at 1440 with 4× CPU throttle (CDP `Emulation.setCPUThrottlingRate`) during a scripted scroll or the reveal (report avg fps and worst frame ms), the JS gz size per page, and a reduced-motion screenshot per page. Save to `experiments/e02-motion/shots/<page>-<v>-<viewport>-<checkpoint>.png`, plus one contact sheet per page (`shots/<page>-sheet.png`, variants as rows, checkpoints as columns, 1440 only).

## Acceptance criteria
1. `npm run build` passes, `npx tsc --noEmit` clean.
2. All variants render at both viewports with no console errors, no overflow at 360 px, and reduced motion works.
3. Harness output exists as specified; report the fps/size table.
4. Nothing outside `experiments/e02-motion/` changed.

## Report back (compact)
Changed files (tree summary) · per-variant table (fps avg / worst frame, JS gz) · implementation choice for E3 and why · your own one-line opinion per experiment on which variant reads best and why · open issues. Leave `vite preview` running on 4174 with its PID. No code dumps.

## Result
Implemented all seven variants in `experiments/e02-motion/` with four HTML entries, shared and per-page TypeScript, CSS, copied WebPs, local textures, Vite config, lockfile and the Playwright/Pillow harness. Pinned Vite's Rollup dependency to 4.62.2 because npm skipped the Windows binary for 4.71.1.

`npm run build`, `npx tsc --noEmit` and `node shoot.mjs` passed. One Chromium browser, 1440×900, 4× CPU throttle, one sample per variant. JS includes shared chunks, gzipped individually.

| Variant | Avg fps | Worst ms | JS gz bytes |
|---|---:|---:|---:|
| E2 A Baseline | 60.0 | 16.8 | 48,043 |
| E2 B Parchment opens | 58.9 | 33.4 | 48,043 |
| E2 C Cooling | 56.8 | 33.4 | 48,043 |
| E3 A Wipe | 60.0 | 16.8 | 48,182 |
| E3 B Nozzle | 60.0 | 16.8 | 48,182 |
| E4 A Depth | 51.4 | 33.4 | 47,793 |
| E4 B Caught light | 55.2 | 33.4 | 47,793 |

E3 uses a 2D canvas over reserved HTML with cached noisy distances. Both mask resolutions reached 60 fps at 390×844 under 4× throttle. Full resolution keeps phone edges fine, half resolution limits desktop pixel work. Zero measured CLS for both reveals.

- E2 B gives the cream a visible origin inside the seal.
- E3 B makes the crust the source of heat and reveals each drink from the top.
- E4 B keeps the invitation readable longer and ties it to the cup with one sweep.

`shots/` contains 66 checkpoints, three reduced-motion views, three contact sheets (`hinge-sheet.png`, `torch-sheet.png`, `type-sheet.png`) and `metrics.json`. No console errors or 360 px overflow. Reload and reduced-motion checks passed. Calculated nav contrast floor 4.58:1 and sampled resting plate contrast ≥ 6.47:1. Phone widths were emulated. Physical phones and other engines remain unverified. E4 dropped frames under throttle.

Preview left at http://localhost:4174/ (PID 17124).
