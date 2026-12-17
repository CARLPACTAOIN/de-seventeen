# Task 008: Hero motion pass (gap removal + rim→seal→dock choreography)

Source brief: the user's "Hero motion pass" brief, copied verbatim in the Appendix below. Read it in full. It **supersedes** task 007's "keep `cfg.length`, beats, scrub, series overlap" decision. Keep the dock destination (the header seal) and the resting layouts, type, content, links and imagery of the first screen and of every section from `#series` down.

Visual reference for the second half: `references/websites/D17-Seal-Transition.mp4` (read-only, paced desktop mockup). No ffmpeg on this machine: to inspect it, load it in a headless Chromium `<video>` via Playwright and capture frames by seeking (`currentTime`), saving them under `web/.astro/qa/hero8/ref/`. Do not embed the video or ship any frame from it.

## Diagnosis already done by Claude (verify, don't redo from scratch)
Files: `web/src/scripts/hero.ts` (207 lines, the whole move), `web/src/styles/home.css` (`.track`, `.stage`, `.series`, `.static`, `.light/.docking/.docked`), `web/src/pages/index.astro`, `web/src/scripts/torch.ts`, `web/src/layouts/BaseLayout.astro` (header, `.brand-seal`, `--hero-header`).
- **Gap:** `.track` = `--length` (280svh desktop / 205svh mobile) with a 100svh sticky `.stage`; the ScrollTrigger runs `top top`→`bottom bottom` (180svh / 105svh of pin). The dock ends at progress .98, but `.series` only has `margin-top: -18svh`, so at release the series top sits at ~82svh and the visitor scrolls ~82svh of bare cream stage before the series arrives. That is the blank stretch. Fix it by having the real `#series` occupy the cream area during the last part of the pin (e.g. a larger negative margin equal to the viewport so the release position is continuous, plus a temporary timeline-driven transform on an inner wrapper that returns to exactly 0 at progress 1), then retune the pin length to the active animation. Measure, don't assume.
- **Lag/fling bugs:** `scrub: .6` lets the rendered timeline trail the native pin, so the stage releases while the seal is still mid-flight (the "faint seal after release" and the "bare cream frame on reverse"). Use direct scrub (`scrub: true`) and a linear master timeline (`ease: 'none'` defaults, local easing only inside the state mapping). No catch-up tweens after leaving the pin.
- **Competing reveal:** `torch.ts` fires its canvas veil on `#series` at 35% visible, which waits until after the release. Per the brief, replace it on the home page with a single restrained reveal owned by the hero timeline (eyebrow + heading as a group, then the centre matcha slightly ahead of the two outer drinks, which enter together; name/price stay with each drink). Remove the import from `index.astro`. Leave `torch.ts` in the repo, unused, unless nothing else references it (then delete it and note that).
- **Angle change:** only two stills exist (`cup.webp` front cutout, `top.webp` overhead). The rim ellipse is measured in `cfg` (`rimX/rimY/rimRx/rimRy`, `topDiameter/topX/topY`). Use the rim as the continuous anchor: the top-down crust is already mapped into the rim ellipse; make the front→top crossfade a short matched cut on the crust, masked by a small travelling warm reflection along the rim, with no second rim visible and no stretch of the printed cup. Report "missing source angles" in the result.
- **Seal:** currently the seal fades to ~7% while the parchment opens (`1 - .93 * ramp(c,0,.5)`) and the ring band thickens to the seal's printed ring width. The brief wants a 1–2 CSS px warm rim highlight, the seal fully opaque and legible throughout, and the cream circle opening *behind* the seal. Keep the seal outside any opacity-changing parent and above the cream layer. Measure the `.brand-seal` slot with getBoundingClientRect (after fonts/decode, on refresh); it stays in layout when invisible.

## Decisions (Claude, for the user's brief)
- Follow the brief's progress table as the starting point, one timeline, then tune. Concrete header handling: fade the small header seal as the big mark takes over (~55–62%), hide the wordmark text (`.brand > span`) out of the flight path during the flight, restore it as the mark settles. The header contrast (`.light`) switches as one unit, driven by the same progress (no separate threshold flash): the divider, nav links and wordmark change together.
- The hero copy fade must keep hidden actions out of the focus order (`autoAlpha`/`inert`), and they return on reverse.
- Reduced motion / `.static` / no-JS: static hero, ordinary series, no pinned spacer, no series negative overlap.
- Phones (`cfg.mobileQuery`): centred cup, shorter travel, recompute on orientation change, rim never clipped by the header.

## Scope
`web/src/scripts/hero.ts`, `web/src/styles/home.css`, `web/src/pages/index.astro` (hero + series markup only where required for the wrapper / reveal hooks), `web/src/layouts/BaseLayout.astro` / `base.css` only if the header needs a hook, `web/tests/home.spec.ts`. /menu, data and the lower sections' resting look stay identical.

## Acceptance (from the brief; report each)
1. No blank interval: at dock completion the series eyebrow + heading are visible under the nav at 390×844, 360×640 (narrowest), 1366×768, 1920×870, 1920×1080; the next scroll moves straight through the products. Test this (assert the series heading rect is inside the viewport at progress 1 and that `#series` top at release equals its natural document position ±1px).
2. Composition parity: capture every 5% of progress forward and in reverse at 1366×768 and 390×844 (`web/.astro/qa/hero8/`); same progress ⇒ same frame. No duplicate seal, clipped cup, overlapping letters, or empty cream viewport.
3. Fling tests: `window.scrollTo` from 0 to past the pin and back several times, and a jump from the overhead (~40%) straight below the pin: the destination shows the right header state and content in the next frame, no late overlay/seal.
4. Dock: flying seal rect ≈ `.brand-seal` rect within 1px at dock end, at 390 and 1366, also after release and after reload mid-pin.
5. Links/keys: View menu, Explore the series (`#series` deep link shows docked state, series visible, no replay), Visit us, keyboard order skips hidden copy mid-pin, browser Back, reload mid-pin, slow image loading (throttle the seal/top images), reduced motion.
6. Before editing, run `node scripts/qa-shots.mjs before8`; after, `after8`. Sections below the series and /menu must be unchanged at rest.
7. `npm run build`, `npx tsc --noEmit`, `npm test` pass. Update tests only where behaviour changed by design (the series offset test will change: document it).
8. Produce a short slow forward/reverse capture and a fast-scroll capture (Playwright `recordVideo` into `web/.astro/qa/hero8/`).

Run one server at a time; stop every server you start. Don't commit. Report compactly: changed files, decisions (especially the measured gap cause and final pin lengths/beats), test results, unverified items. Append a "Result" section to this file.

## Appendix: user brief (verbatim)
See the conversation brief "De Seventeen Brew Haven · Hero motion pass"; its tables are reproduced here.

| Clip time | What is visible | Change |
| --- | --- | --- |
| 6.9–8.5 s | The copy clears while the enlarged drink is still far right, close to the navigation. | Begin moving inward as the type leaves. Keep the rim below the header. |
| 9.23–9.30 s | The full cup gives way to a nearly overhead view in a few recorded frames. | Make the rim a continuous visual anchor through the angle change. |
| 11–12.3 s | The toasted circle becomes a seal. A thick ring expands, then the mark becomes very pale. | Keep a thin rim highlight. Expand the cream layer behind a fully legible seal. |
| 13.0–14.4 s | The moving mark touches the wordmark. Once it lands, the series title is still at the bottom of a mostly empty viewport. | Delay the wordmark return. Reveal the series during the flight. |
| 26.1 s and 29.4–29.6 s | On reverse there is a bare cream frame. On fast forward the overhead shot scrolls away with the next section visible below, then a faint seal appears. | Synchronize the visible scene and pin release in both directions. |

| Progress | Direction |
| --- | --- |
| 0–18% | Preserve the first screen at rest. Let the cue and cup caption leave first, then the actions and title with a small upward fade. Start moving the cup inward before the last line disappears. Limit extra zoom to the space available below the header. |
| 12–48% | Follow the center of the top rim from its current position toward the center of the usable stage. Raise the viewing angle continuously. Let the cup body and contact shadow recede as the surface opens. Avoid a second push after centering. |
| 44–62% | Briefly show the full crust. Trace a fine warm highlight around the rim, about 1–2 CSS pixels at laptop size. Blend the seal into the same circle, matching center and outer diameter. Fade the small header icon as the large mark takes over. |
| 62–81% | Open the cream circle behind the seal, starting at the rim. Grow until it covers the farthest viewport corner. Keep the 17 opaque as it travels. Transition the header contrast as one unit, including the divider and nav links. |
| 65–93% | Move the seal up and left on a shallow curve. Shrink faster in the first half so it clears the incoming title. Ease gently into the actual header icon slot. Keep the wordmark out of the flight path and restore it as the mark settles. |
| 76–100% | As the seal clears the title area, bring in the eyebrow and heading as a readable group. Introduce the center matcha a little ahead of the two outer drinks, which enter together. Keep each name and price with its drink. Release directly into the real section. |

Prefer a single restrained title reveal; remove the competing spark/letter wipe. Keep the final cards stable. No forced snap, bounce, loading ring or extra scene.

Implementation details (brief §1–5): diagnose the angle change frame by frame; separate the moving mark from the wipe (aria-hidden noninteractive overlay, measured target, visibility swap at matching rect, labelled home link throughout); overlap the real next section (one heading, one list, one owner per animated property, no second trigger; on short screens the title + cup tops suffice, never shrink the section); handle discontinuous scroll (direct scrub, linear master, render from current progress on refresh, discard late frame loads, no wheel interception/scroll locks/per-frame layout reads — cache rects on refresh); mobile + reduced motion as above.

## Result

Implemented in `web/src/scripts/hero.ts`, `web/src/styles/home.css`, `web/src/pages/index.astro` and `web/tests/home.spec.ts`. Removed `web/src/scripts/torch.ts` after confirming there were no other callers.

The old 18svh overlap left the series 630.16px down at 1366×768 and 692.28px down at 390×844 on release. The 0.6s scrub also let the rendered state trail the sticky stage. One linear, directly scrubbed timeline now drives the scene. The real section overlaps the full stage below the measured header. Active pin distances are 160svh desktop and 100svh portrait (normally 260/200svh total tracks).

Copy clears by 18%. The cup moves inward from 9%, the crust matches the rim at 21–26%, and overhead settles at 46%. The old blend exposed two rim edges and carried the base offscreen. With **missing source angles**, the new cut uses the two existing stills, a travelling glint and uniform scaling of the print. A 1.6px trace starts at 44%. The seal blends in at 54–62%, cream opens behind it at 62–81%, and it flies at 65–93%. Header contrast follows the wipe crossing the measured nav. The title enters at 76–89%, matcha at 81.5–96%, and both outer drinks at 85–100%.

1. The eyebrow and heading were visible at dock and release at all five required sizes. Series top at release measured 85px on both phones and 102.8/107/109px at 1366×768, 1920×870 and 1920×1080. Replaced the 18svh assertion with natural position and header alignment within 1px plus continuous product scrolling.
2. Compared 42 forward/reverse pairs at 5% steps under `web/.astro/qa/hero8/{1366x768,390x844}/`. Matching compositions throughout. 38 pairs were pixel-identical, four differed by at most 2/255 per channel in the cards. No visible double seal, clipping, letter collision or blank frame. Reference seeks are in `ref/`.
3. Repeated jumps past release and back, including from 40%, passed next-frame checks in Chromium. Also tested resizing to landscape.
4. The overlay matched the header slot within 1px at 93%, release and beyond after mid-pin reload at 390 and 1366.
5. Menu, series, Visit, deep links, Back, keyboard order, delayed top/seal requests, reduced motion and no-JS checks passed.
6. Ran `node scripts/qa-shots.mjs before8` before editing and `after8` after rebuilding. See `web/.astro/qa/redesign/`. The series anchor intentionally moved. Lower layouts match visually with minor rounding differences. Final /menu captures matched pixel-for-pixel.
7. `npm run build`, `npx tsc --noEmit` and `npm test` passed (20/20). Reused the existing preview on 4173. No new server, dependencies or commit.
8. Recorded and opened `web/.astro/qa/hero8/slow.webm` (15.72s forward/reverse) and `fast.webm` (4.96s), both 1366×768.

Not verified on physical phones, Safari or Firefox.
