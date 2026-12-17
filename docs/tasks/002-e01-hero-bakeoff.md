# Task 002: Experiment 1, "One cup, two ways" (hero bake-off)

## Objective
Two throwaway prototypes of the SAME scroll-driven hero move for the Matcha Egg Brûlée, built side by side so the user can compare a real-time 3D route against a 2.5D photographic route.

## Read first
`AGENTS.md`, then `docs/technical-architecture.md` ("Ownership" section), `docs/motion-design.md`, `docs/creative-direction.md` (Environments, Type).

## Files you own
`experiments/e01-hero-bakeoff/**` only. Do not edit anything else. Copy assets in (never move or edit the originals).

## Stack
Vite + TypeScript + React 19 + three + @react-three/fiber + @react-three/drei + gsap (ScrollTrigger). Project-local deps only. Node 22 (`.nvmrc`). Fonts: Bodoni Moda (display ≥ 28 px, `font-optical-sizing: auto`) + Jost (text), self-hosted or Google Fonts. No Tailwind, no Lenis.

Two pages: `/3d.html` and `/photo.html`, plus `/index.html` linking both.

## The move (identical in both; all values in ONE editable config file `src/timeline.ts`, commented so a learner can tweak framing, distance and timing)
Pinned section ~250vh on desktop, ~180vh on mobile. Scrubbed (`scrub: 0.6`), fully reversible.
| progress | camera / image | DOM |
|---|---|---|
| 0 | establish: cup at right third, dark scene | Headline "Meet me at Seventeen." in Bodoni Moda (no single-word italic or color accent), plus a live "View menu" link (always clickable, jumps past the pin) |
| 0–0.35 | push in, focus pull onto the print | headline drifts and fades. Caption "Matcha Egg Brûlée" |
| 0.35–0.7 | rise to a top-down view of the brûlée crust, rim circle centered | caption fades |
| 0.7–1 | **hinge**: the round rim/crust match-cuts to the round brand seal (`references/branding/seal.png`, resize to ≤ 1024 px WebP) at the same screen position and size, while the background "cools" from Roast Black #171411 to Vanilla Cream #FAF6F0 | below the pin, a cream editorial block (placeholder menu teaser: 3 Egg Brûlée items with prices from `data/menu.draft.json`) |

## Route A: real-time 3D (`/3d.html`)
- Model: copy `studio/blender/output/cup-matcha.glb`, optimize with `@gltf-transform/cli` (meshopt + WebP textures). Report the size before and after.
- R3F `<Canvas frameloop="never">`, advanced from `gsap.ticker` only while the canvas is visible. A single mutable scene-state object is tweened by the ScrollTrigger timeline. No React state per frame.
- Dark studio: key light from the left, a ground plane with a soft contact shadow. drei `PerformanceMonitor` → adaptive DPR, clamped to [1, 1.75] (≤ 1.25 when coarse pointer).
- Focus pull: lightweight (a blurred-backdrop trick or a simple DoF pass, but only if cheap). The camera ends exactly top-down so the rim projects to a circle.
- Hinge: a DOM `<img>` of the seal over the canvas, positioned from the projected rim radius, crossfaded and scaled.

## Route B: 2.5D photographic (`/photo.html`)
Images (copy from `studio/photography/candidates/matcha-egg-brulee/`; if a file is missing, use the approved studio photo as a stand-in and report it):
`matcha-egg-brulee.dark-wide.v1.png`, `matcha-egg-brulee.dark-topdown.v1.png`, `matcha-egg-brulee.cutout.v1.png`, `counter-plate.dark-wide.v1.png`. Convert to AVIF/WebP at ≤ 1920 px wide.
- Layers: counter plate (back) + cup cutout (front) for parallax depth on the push-in, with the dark-wide photo as the alternative single-layer establishing frame. Pick whichever composites more convincingly and report which.
- Focus pull: CSS `filter: blur()` on the back layer, or a tiny WebGL shader if it looks better. Light sweep: one soft warm gradient pass over the cup (blend mode), done once.
- Top-down: crossfade/zoom into `dark-topdown`, rim centered. Then the same seal hinge as A.
- Must be pure DOM + GSAP (no three) unless a shader clearly earns its weight.

## Both routes
- Readiness gate: start the timeline only after fonts plus the first frame (model or images) are ready. Before that, show a static poster (the dark-wide photo) at the same layout, so there is no CLS and nothing appears before it is ready.
- `prefers-reduced-motion`: no scrub. Show the three key frames as static stacked images with captions.
- No-WebGL (route A): fall back to the route-B establishing frame.
- Reload mid-scroll: initialize at the current progress with no replay. No horizontal overflow at 360 px.
- Mobile layout: headline stacked above the cup.

## Measurements to report
- Route B: JS bundle gz size; total transferred bytes on first load and at full scroll.
- Route A: the same numbers, plus triangles and draw calls.
- A Playwright script `experiments/e01-hero-bakeoff/shoot.mjs` (vite preview server) that screenshots both routes at progress 0, 0.25, 0.5, 0.75, 1 and reverse→0, at 390×844 and 1440×900, into `experiments/e01-hero-bakeoff/shots/`. Also report the average fps over a full scroll at 4× CPU throttle (CDP) for each route.

## Acceptance
Both pages run via `npm run dev` and `npm run build && npm run preview`, with no console errors. Shots generated. Numbers reported. Do not judge the visuals yourself beyond obvious breakage; Claude reviews them.

## Report (append "## Result" here)
Changed files (summary), commands and results, sizes, fps, known issues, anything stubbed.

## Result

Partial verification. All implementation files are under `experiments/e01-hero-bakeoff/`. Added Vite entries, the shared sticky stage and GSAP timeline, menu generation from the draft JSON, photo layers, R3F scene, model preparation and Playwright capture script. The four WebPs and 1024 px seal came from the supplied originals. Used the transparent cup over the counter for independent focus and parallax. The dark-wide photo is the poster and no-WebGL fallback. No image substitutes.

- Node 22.24.0. Registry requests failed with EACCES. Recovered local tools from npm's cache. `npm run dev`, `npm run build` and Vite preview ran in partial mode. Playwright passed 360 px overflow, reduced motion and forced no-WebGL checks on dev and preview with no console errors. The shared timeline passed strict TypeScript checking. Full type checking is blocked by missing 3D packages.
- `node shoot.mjs photo` produced 12 PNGs and `shots/metrics.json` under the experiment. Both reverse frames matched the opening PNGs byte for byte. Mid-scroll reload and menu jump passed. Route B JS was 47,689 bytes gzip. CDP recorded 1,253,562 bytes initially and at full scroll on both viewports, cold cache on local preview. Average browser frame rate during a four-second scroll at 4× CDP CPU throttle was 52.5 fps at 390×844 and 28.9 fps at 1440×900. These are provisional results with Georgia and Arial fallback fonts.
- Route A source GLB is 3,450,788 bytes. Three, Fiber, Drei, glTF Transform and the two Fontsource packages were absent from the offline cache. The local build substitutes a poster for the unavailable 3D module. No optimized size, real 3D screenshots, draw counts, triangle counts or route A performance figures are available. The 3D implementation is unverified.
- To finish in a network-enabled terminal in the experiment, run `npm install`, `npm run typecheck`, `npm run build` and `npm run preview`. Build and dev prepare the optimized GLB automatically when the CLI is installed. Run `npm run shoot` against preview on port 4173 to capture both routes with the specified fonts. Prices remain draft placeholders. Visual review remains with Claude.

## Claude finish + review (2026-12-18)
- Installed deps with network (Codex's sandbox had none), then typecheck and build passed. Fixed the Bodoni font path (`latin-opsz-normal`). GLB optimized from 3.45 MB to 335 KB.
- Route A (3D): 390 KB gz JS. 33k triangles, 12 draw calls. Headless fps at 4× throttle was 4.2 (390) and 1.1 (1440). Likely software GL in headless, so not conclusive, but bad. Visibly CG: zigzag cream, flat two-tone background. The top-down shows the print decal over the crust (bug). Mid-reload assertion fails.
- Route B (2.5D): 48 KB gz JS, ~1.25 MB of images. 56 fps at 4× throttle. Retimed in `src/timeline.ts`: push 0–.3 (close .84/.6 so the crust stays in frame), top-down by .55 and held to .68, seal .68–.8, cool .8–.92. The caption is held fully visible from .2 to .42. Every beat now reads at 390 and 1440. Minor: at 390, mid-crossfade (0.5), the cup silhouette ghosts behind the top-down shot.
- Recommendation: Route B for the hero. Keep the 3D route only as an optional, later "spin the cup" showcase once Blender quality improves.

## Photo hero v2 (Claude, 2026-12-18, 2 refine rounds + 2 nudges)
- Headline sits between the counter plate and the cup (depth). The cup's clear rim overlaps the "t" of "at". Fixed nav (De Seventeen / Menu / Visit) replaces the corner link.
- Rise = the rim ellipse (measured in cup.webp) opens into the top-down crust circle while the front cup scales with it and fades. Soft vignette, no square photo edges.
- Hinge: the ring draws around the crust, then the seal (ring band = seal's printed ring) replaces it. Background cools to cream. The seal docks into the nav logo, and `#menu` overlaps the last 18svh so the scroll lands on content.
- Grain overlay. All framing/beat values live in `src/timeline.ts`. `POINTS=0,.2,... node shoot.mjs photo` for custom checkpoints.
- Verified (Playwright, 1440×900 + 390×844): 10 checkpoints, reverse, reload mid-scroll, menu jump. 34–37 fps at 4× throttle. Not yet checked: 360/768/1920, reduced-motion visuals, a real phone.

## v3 (2026-12-18): user feedback "counter visible early in top-down transition; menu section bland"
- Rise mask now starts at 0.9× the crust radius, fading inward. Counter is revealed only after the front cup fades (e ≥ .55). Verified at .34–.52.
- Menu section rebuilt from data at build time (`vite.config.js`). Egg Brûlée Series trio from new cutouts (`public/trio-*.webp`, cropped to alpha so they share one baseline). Full-menu index by group with real item counts and lowest prices, dotted leaders, "Open the full menu" (→ /menu, built in Phase 4). Visit block from `data/business.json` (placeholders).
- Verified 1440 + 390: trio baselines aligned (img bottom 901, names 931), no horizontal overflow. Gotcha: the Playwright MCP browser cached old CSS; add `?v=` when re-checking after a rebuild.
