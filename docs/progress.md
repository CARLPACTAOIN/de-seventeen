# Progress — session handoff

_Last updated: 2026-12-18 (end of session 2)_

## TL;DR for the next session
- **Phase 4 is built:** `web/` is the Astro 7 site (static, plain CSS tokens). `/menu` is done (task `docs/tasks/003`): Lighthouse mobile 100/100 (Codex run), 6/6 Playwright tests, ~84 KB transfer, works without JS. The home page `/` has the photo hero ported from e01 v3, plus the Egg Brûlée series, menu index and Visit sections.
- Reviewed by Claude in Playwright at 390 and 1440 (menu, search, filters, URL state; hero beats 0/.45/.72/dock; reduced motion; no overflow). Fixes applied: price column gap, filter-row fade on mobile, branded search clear button, favicon, docked-header background, and hidden hero layers until ready (this removed a first-paint flash on phones).
- Session 2b: home hardening. Hero images now come from `src/assets/hero/` with size variants (the script picks per screen and DPR; the poster uses srcset). Layers load after `load`, so the poster paints first. Fixed: the Egg Brûlée heading was ivory on cream (1.09:1, a `.home header` selector leak), the brand link had no accessible name on phones, the favicon pulled a 131 KB seal, and without JS the hero left an empty 260svh pin. Added `tests/home.spec.ts` (6 tests; 12/12 total pass).
- Home Lighthouse mobile: accessibility 100. Performance 87 simulated (LCP 3.8 s, Lantern counts it as render delay) / **90 with devtools throttling (LCP 2.3 s, FCP 2.2 s, TBT 270 ms)**. 513 KB total. Remaining levers if needed: AVIF poster, subset Bodoni to the hero glyphs, a lower priority for the GSAP chunk.
- **Phase 6 done (picks B/B/B integrated in `web/`).** Hinge = parchment opens (`hero.ts`, `.paper` + ring rides the edge); caught light = the headline is background-clip text lit by the same sweep as the cup; torch reveal = `src/scripts/torch.ts` on the series heading + trio (once, at 35% visible; reduced motion and already-scrolled-past = no reveal). Prototypes stay in `experiments/e02-motion/` (task 004).
  - Evidence (Claude, Playwright 1440/390): caught-light, parchment and dock frames in `web/.astro/qa/p6-*.png`; slowed-clock torch frames `torch-{1440,390}-{450,700,950}.png`. 12/12 tests pass, tsc clean.
  - Home Lighthouse (devtools throttling): perf 88, a11y 100, LCP 2.4 s, TBT 300 ms. 4× CPU fps (this laptop, headless): push 34, rise 24 (worst 100 ms), hinge 42, torch 54. The push/rise cost predates Phase 6 (per-frame mask/filter on the crust and plate) and belongs to Phase 9.
- **New owner material (2026-12-18):** `references/menu/` hi-res printed menu (11 pages) and `references/interior/` (31 night photos).
  - Menu checked line by line against `data/menu.draft.json`: all existing prices matched. Added Sandwich Combo (3), Rice Bowl chicken tocino RB1–5 and beef tapa RB6–10, Shawarma (2), Pasta (4), `foodAddOnsPHP` (5); pins fixed (Oreo Coffee Latte frappe unpinned, Avocado smoothie pinned, Shanghai (4) instead of Homemade Siomai (7): ambiguous), `newOnPoster` on Macaroni Overload + Chicken Skin, 12 premium espresso descriptions, hot drinks note. Now 28 categories / 186 items. Egg Brûlée prices are not on the printed menu (still placeholders).
  - `data/business.json` from the menu cover: phone, hours Mon–Sat 10–21 (Sunday closed inferred), Instagram, GCash, tagline "Cafe & Resto"; `hours` and `phone` removed from placeholders; open questions in `toConfirm`. Phone shown in the home Visit section.
  - /menu: "New" marker, food add-ons under Meals, partial `options` supported, fix for overlapping category filters (6 categories in Meals) + regression test. 13/13 tests pass.
  - Interior photos: usable picks IMG_4829 / IMG_4836 (fairy lights + spiral lamp + lit sign), IMG_4855 (sign close-up), IMG_4845 (espresso machine), IMG_5449 (wide daylight, has a camera date stamp to crop). Flash-flat and noisy overall; IMG_4843(1) duplicates IMG_4843; IMG_5665/5668 show customers' faces (do not publish without consent). Graded (v2) by `scripts/grade_interior.py` into `studio/photography/interior/`; IMG_4829 is in the home Visit section (`web/src/assets/interior/dining-corner.jpg`), registered with ownerVerified false.
- **Session 3 (2026-12-18): home below the hero + /menu redesigned (task `docs/tasks/005`, Codex implemented, Claude reviewed).** Hero unchanged (verified: fresh scroll to the dock, reload mid-scroll, fast reverse; `#series` offset asserted in tests). /menu = Coffee / Other drinks / Food + chips (`src/menu-groups.ts`), global search, `?view=all` full list. 15/15 tests, tsc clean. Before/after shots: `web/.astro/qa/redesign/` (`web/scripts/qa-shots.mjs <prefix>`). Pin: plus code 4R4H+WMC → `business.directionsUrl`.
  - Open for the owner: the trio copy (draft), Egg Brûlée prices, Messenger link, the Sunday-closed inference.
- **Session 4 (2026-12-18): new hero first viewport (task `docs/tasks/007`, Codex implemented, Claude reviewed).** Cormorant headline, location line, View menu / Explore the series, drink caption + sprig, visible header seal with Home / Menu / Visit us. Cup is a real eager `<img>` in a CSS `.cup-slot`; `hero.ts` reads the slot for the rest pose, and the pin beats/length/dock are unchanged (user decision). 18/18 tests, tsc clean, dock offset 0px at 390/1366. Captures: `web/.astro/qa/hero7/`. Not tested: real phones, Safari/Firefox.
- **Session 5 (2026-12-18): hero motion pass (task `docs/tasks/008`, Codex implemented, Claude reviewed).** Gap cause: `#series` overlapped the pin by only 18svh, so 630px of bare cream scrolled by after the dock at desktop size and 692px on mobile. Now the series is revealed inside the pin and released under the header. The pin is 160svh on desktop and 100svh in portrait, with direct scrub and a linear timeline. Matched two-still rim cut. Seal stays opaque, cream opens behind it, flight 65–93%. The hero timeline owns the series reveal; `torch.ts` was deleted. 20/20 tests, tsc and build clean. Claude checked 1366 and 390 in Playwright: dock 0px, heading under the nav at release, flings and the 40%→below-pin jump land correctly within 2 frames, no console warnings. Captures are in `web/.astro/qa/hero8/` (`slow.webm`, `fast.webm`, `claude-*-sheet.jpeg`). Open for the user: on phones the centre matcha enters before the Eggspresso card above it.
- Preview banner ("Preview build: some prices…") removed at the user's request (2026-12-18). It was the only on-page placeholder warning; the no-deploy-with-placeholders rule still applies.
- **Session 5 (2026-12-18): deploy prep.** `web/vercel.json`, Node 22 engine, noindex guard while placeholders remain, `references/` git-ignored (see decisions). Build verified. Pushed to github.com/CARLPACTAOIN/de-seventeen (public). Vercel: project `de-seventeen` on the user's account (team ceejay10), root `web`, Node 22, include files outside root; `.vercelignore` uploads only web/ + data/. Live in production (user decision, placeholders still shown, noindex): https://de-seventeen.vercel.app. A first deploy always goes to production; later ones can use `--environment preview`. GitHub repo connected: pushes to `main` deploy production, other branches get previews. (An earlier project created by mistake on another account, pakilasraa, was deleted.)
- **Session 6 (2026-12-18): first-load hero entrance (brief `entrance/D17-Entrance-Claude.md`).** `src/scripts/D17-Entrance.mjs` (supplied module, unmodified) runs as a classic inline script right after the hero (imported `?raw` in `index.astro`), so it starts before first paint rather than after the GSAP bundle. Hooks: `scene` (plate wrapper scaled around the cup's measured base + cup and glint wrappers at 50% 97%), `shade` (`.shade-clip`, above the cup, below text), `rule` (new `.rule` in the header; root is the box-less `.page[data-d17-root]` wrapper), `location`, `line`/`name` (inner spans; `.line` clips), `glint` (rim box from hero.ts cfg), `actions`/`detail` (inner spans; links and scroll-driven parents untouched). Skips: already painted, reload with a saved scroll position, image error, plus the module's own (hash, back/forward, reduced motion, scrolled). `window.d17StopEntrance` exposed. Resting geometry and document height equal the pre-entrance build at 390/1366/1920; 20/20 tests; behaviour matrix `web/.astro/qa/entrance/behaviour.mjs` (37 checks) passes. Not tested: real phones, Safari/Firefox, Lighthouse.
- **Next action:** owner review of the new hero, commit (nothing committed yet), then Phase 7.

## Web app (`web/`)
| Path | What |
|---|---|
| `src/layouts/BaseLayout.astro` | shell, dev banner computed from placeholders, `hero` prop = fixed transparent header on home |
| `src/pages/menu.astro` + `src/menu.ts` + `src/styles/menu.css` | /menu (tables, filters, search, URL state) |
| `src/pages/index.astro` + `src/scripts/hero.ts` + `src/styles/home.css` | home: hero config at the top of `hero.ts` (same values as e01 `timeline.ts`) |
| `src/assets/hero/` | hero/trio WebPs copied from e01 (originals untouched); variants are generated at build |
| `tests/menu.spec.ts`, `tests/home.spec.ts` | `npm test` (Playwright, 12 tests) |
| Home JS | 46 KB gz (GSAP + ScrollTrigger); budget is 90 KB |

## Where things are
| Thing | Location | Status |
|---|---|---|
| Hero prototype (winner) | `experiments/e01-hero-bakeoff/` → `npm run dev`, open `/photo.html` | v3. All framing/beat values live in `src/timeline.ts`. Layer drawing in `src/main.ts`. Menu/visit sections are generated in `vite.config.js` from `data/` |
| 3D route (lost) | same folder, `/3d.html`. Generator `studio/blender/generators/cup.py` | Parked. Possible later "spin the cup" moment. Known gaps: `docs/tasks/001` |
| Screenshot harness | `node shoot.mjs photo` (needs a preview on :4173). `POINTS=0,.2,... ` for custom checkpoints | Asserts reload mid-scroll, menu jump, reduced motion, no-WebGL, 360 px overflow |
| Approved photos (read-only) | `studio/photography/approved/` (matcha, eggspresso, cocoa studio shots) + `studio/photography/web/` AVIF/WebP | ownerVerified = false |
| Hero/trio layers | `studio/photography/candidates/` (matcha dark-wide, dark-topdown, cutout, counter plate; eggspresso + cocoa cutouts) | Shortlisted, in use by the prototype |
| Photo registry | `studio/photography/registry.json` | Up to date |
| Business data | `data/menu.draft.json` (167 items / 23 categories), `data/business.json` | **Fabricated placeholders** (user-approved): hours, phone, geo, Messenger, pin meaning, Egg Brûlée prices ₱140/150/145. Deploy is blocked until replaced |

## Decisions this session (details in `docs/decisions.md`)
Stack Astro + R3F + GSAP, native scroll, no Tailwind. Concept "Meet me at Seventeen" + "Torched" motion + rim-to-seal hinge. Type Bodoni Moda (display ≥ 28 px) + Jost. Hero = 2.5D photographic. Style master = ChatGPT matcha photo, for quality and realism only.

## Hero v3 storyboard (as built)
0 headline between the counter plate and the cup (the cup's rim overlaps the "t") → 0–.3 push-in, focus pull, one torch light sweep, caption → .3–.55 the rim ellipse opens into the top-down crust → .62–.74 a ring draws, then the seal replaces the crust → .74–.8 background cools to cream → .8–.9 the seal docks into the nav logo → `#menu` overlaps the end of the pin.
Known open polish: phone mid-crossfade softness; untested at 360/768/1920, reduced-motion visuals and a real phone; only matcha is in the hero (eggspresso/cocoa would need dark layers, ~80k Codex tokens each).

## Environment and tool gotchas
- Node 22.24.0 via nvm (machine-wide; the user's other projects may need `nvm use 20.19.4`). Blender: `.tools/blender-5.3.1-windows-x64/blender.exe`.
- Codex: `D17/.codex/config.toml` enables network + npm-cache writes for the `codex:rescue` runtime (verified). `curl -o NUL` shows 000 in the sandbox; that's harmless.
- Image gen: `/d17-photo` skill (`codex exec`, prompt via stdin). Run with the Bash tool's `run_in_background`, never a shell `&`. Check jobs with `tasklist | grep -i codex`. ~20k tokens per image.
- A Vite preview left by Codex may still hold port 4173 (PID changes). It serves `dist/` live, so reuse it or stop it. Playwright MCP caches CSS: add `?v=` after rebuilds. MCP screenshots must be saved inside `D17/`.
- Nothing is committed yet (repo initialized on `main`). Commit only when the user asks.

## Waiting on the user / owner
- Real assets: logo vectors + clean cup print (`references/branding/`), menu photos (`references/menu/`), product photos (`references/photography/originals/`), interior (`references/interior/`), cup measurements.
- Owner confirmation of all placeholder facts and the drink description copy.
