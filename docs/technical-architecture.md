# Technical architecture (proposal, validated in Phase 3/4)

npm versions checked 2026-12-17: astro 7.5.2, next 16.5.3, vite 8.4.4, react 19.3.1, three 0.187.0, @react-three/fiber 9.8.2, drei 10.7.9, gsap 3.15.1 (standard no-charge license, all plugins included), lenis 1.3.31, tailwindcss 4.3.5, @playwright/test 1.66.0, @gltf-transform/cli 4.5.1, sharp 0.35.6. Node 20.19.4 is installed, but **Astro 7 requires Node ≥ 22.23.4**, so Node must be upgraded before Phase 4 (approval needed). Note: R3F 9.8 peers react <19.4.

## Stack decision: **Astro + React islands + R3F + GSAP**
| Option | Verdict |
|---|---|
| **Astro** (recommended) | Static HTML first, so customers get menu/hours with ~0 JS. The 3D scene is one lazily hydrated React island (`client:visible`/idle), so 3D never blocks basic info. Build-time responsive images (`astro:assets`). View Transitions for page changes. Free static hosting. |
| Next.js 16 | Excellent, but this site has no server needs. Static export ships the React runtime on every page, and image optimization in export mode needs a custom loader. More framework than the job needs. |
| Plain Vite | Fine for experiments (we use it in `experiments/`), but we'd hand-roll routing, SEO and images. |

- **3D:** three + @react-three/fiber + drei, importing only what's used. Fallback: a raw three.js scene if R3F overhead shows up in profiling.
- **Animation:** GSAP + ScrollTrigger only. No framer-motion and no second animation lib.
- **Smooth scroll:** start with **native scroll**. Add Lenis only if testing shows a real need, because it fights mobile momentum and anchor jumps.
- **Styling:** plain CSS with custom-property tokens and cascade layers, not Tailwind. The design is bespoke editorial, and utility classes add little here. Reversible.
- **Assets:** gltf-transform (meshopt + KTX2), sharp/Pillow for images. **Tests:** Playwright.
- **Hosting (later, needs approval):** Cloudflare Pages / Netlify / Vercel free tier.

## Ownership: one loop, one scroll listener
- **Scroll position** is native. **ScrollTrigger** converts it into timeline progress. Inside the hero pin only, `web/src/scripts/scenes.ts` plays the scroll position between the two rests (hero, series) after a wheel, touch or key gesture, and completes anything left in between (scrollbar, touch momentum). Its blocking listeners are attached only near the pin.
- **Time:** `gsap.ticker` is the single rAF. R3F `<Canvas frameloop="never">` is advanced from the ticker (`advance(t)`) only while the scene is on screen and something changed.
- **State:** the scroll timeline tweens a plain mutable `sceneState` (camera position and target, focus distance, exposure, environment mix). The scene reads it each frame. No React state per frame.
- **DOM:** captions animate in the same GSAP timeline as the camera, so they cannot drift. Hover and micro-interactions are CSS.
- **Lifecycle:** every island creates its timelines in a `gsap.context()` and reverts it on unmount. GPU resources are disposed on unmount. `ScrollTrigger.refresh()` runs only after fonts and the poster have loaded, which prevents "works only after refresh".

## Rendering tiers (decided at runtime, before loading 3D)
| Tier | Who | Hero |
|---|---|---|
| 0 | reduced motion, Save-Data, no WebGL | static poster + live HTML |
| 1 | phones / low GPU | lightweight scene or 2.5D stills, DPR ≤ 1.25 |
| 2 | desktop capable | full scene, DPR ≤ 1.75 adaptive (drei PerformanceMonitor) |

## Performance budgets (Core Web Vitals p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1)
- Critical path (HTML+CSS+fonts+hero poster): ≤ 250 KB transferred. JS needed before first interaction: ≤ 90 KB gz, excluding the 3D chunk.
- 3D runtime chunk: lazy, ≤ 250 KB gz. Scene assets: tier 2 ≤ 2 MB, tier 1 ≤ 0.8 MB.
- Scene: < 50 draw calls, < 150k triangles, textures ≤ 2K in KTX2. Render on demand; pause off-screen and on `visibilitychange`.
- `/menu`: no 3D at all, usable on a 3G profile in < 3 s.

## Repo layout
```
web/            Astro app (created in Phase 4)
experiments/    isolated Vite prototypes (e01-hero-bakeoff, ...), throwaway
studio/         photography (prompts, candidates, approved, web, registry.json), blender (generators, output), renders
data/           menu.draft.json → menu.json once owner-verified
references/     read-only originals
scripts/        pipeline scripts (photo_variants.py, ...)
.tools/         local portable tools (Blender), gitignored
```

## Collaboration: Claude ↔ Codex
- **Code tasks:** Claude writes a short task brief in `docs/tasks/NNN-<slug>.md` (objective, files owned, constraints, acceptance criteria), then calls `codex:codex-rescue` with "Do task docs/tasks/NNN-…md". That avoids pasting large context. Codex reports changed files, results and blockers. Claude reviews the diff at integration points and renders the result in Playwright.
- **Images:** `codex exec` with the built-in `image_gen` tool, wrapped by the `/d17-photo` skill. Verified working 2026-12-17.
- **Second opinion:** `/codex:review` or `/codex:adversarial-review` on large diffs only.
- One owner per file at a time. Codex never edits docs other than its own task file's "Result" section.

### Codex sandbox gotcha (diagnosed 2026-12-18)
- `codex:rescue` goes through the plugin's app-server runtime with `sandbox: workspace-write` and the strict defaults: **no network** (curl → 000) and **no writes outside the repo** (npm → EACCES on `%LOCALAPPDATA%\npm-cache`). Plain `codex exec -s workspace-write` (used by `/d17-photo`) had network and cache access in the same test.
- Fix (applied 2026-12-18 with user approval, verified: Node fetch → registry OK, `npm view` OK): project-only `D17/.codex/config.toml` with `[sandbox_workspace_write]`, `network_access = true` and `writable_roots = ['C:\Users\cjcar\AppData\Local\npm-cache']`.
- Note: `curl -o NUL` still returns 000 inside the sandbox (the NUL device is blocked), not a network failure.
