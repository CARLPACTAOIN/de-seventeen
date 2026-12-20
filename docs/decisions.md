# Decisions log

Format: date — decision — why — status (proposed / accepted / reversed)

- 2026-12-17 — Repo is its own git root at `D17/` (the home folder is also a git repo, unrelated) — isolation — accepted
- 2026-12-17 — Starter kit kept untouched in `D17-AI-Starter/` (gitignored). Refs copied to `references/`, menu to `data/menu.draft.json` — preserve originals — accepted
- 2026-12-17 — Image generation via `codex exec` + built-in image_gen, wrapped in `/d17-photo` — verified working, subscription-only — accepted
- 2026-12-17 — Stack: Astro + React islands + R3F + GSAP/ScrollTrigger. Native scroll (Lenis deferred). Plain CSS tokens (no Tailwind) — see technical-architecture.md — accepted (user 2026-12-17)
- 2026-12-17 — Single loop: gsap.ticker drives R3F (`frameloop="never"`). ScrollTrigger is the only scroll listener — avoid competing loops — accepted (user 2026-12-17)
- 2026-12-17 — Concept: "Meet me at Seventeen" + "Torched" motion language + rim-to-seal hinge — creative-direction.md — accepted (user 2026-12-17)
- 2026-12-17 — Hero tech decided by bake-off (real-time 3D vs 2.5D photographic), not assumed — risk of uncanny CG on phones — accepted (user 2026-12-17)
- 2026-12-17 — `/menu` as a standalone, JS-optional page, built early — customers first — accepted (user 2026-12-17)
- 2026-12-17 — Owner facts fabricated as flagged placeholders (`data/business.json`, Egg Brûlée ₱140–150) — owner unavailable, user instruction — accepted. Deploy blocked until replaced
- 2026-12-17 — Style master = ChatGPT matcha photo, used for clarity/realism only. Lighting, background and mood vary — user — accepted
- 2026-12-17 — Tools: portable Blender 5.3.1 in `.tools/`, Node 22.24.0 via nvm — user-approved — accepted
- 2026-12-17 — Type: Bodoni Moda (display ≥28px, opsz auto) + Jost (text/UI/prices). No single-word italic accents, no eyebrow caps — ui-ux-pro-max + frontend-design review — accepted (user delegated)
- 2026-12-18 — Hero route: 2.5D photographic (48 KB JS, 56 fps throttled, photoreal) over real-time 3D (390 KB, CG look) — E1 evidence — accepted (user 2026-12-18)
- 2026-12-18 — `/menu` layout: one size-column table per category (sizes headed once, like the printed boards), giant Bodoni group names as the single bold element, text-button filters with an espresso underline. No cards, pills or icons — ui-ux-pro-max + frontend-design — accepted (Claude, art direction; user to review)
- 2026-12-18 — `/menu` ships no framework JS (inline vanilla script, ~1 KB gz). Without JS, the group row is an anchor jump nav — JS-optional menu — accepted
- 2026-12-18 — Home hero ported as one vanilla TS module (`web/src/scripts/hero.ts`, beat values unchanged from e01 v3). The site header becomes fixed and transparent on home (`hero` layout prop); its seal is the dock target — no React needed for the 2.5D route — accepted
- 2026-12-18 — Phase 6 picks integrated into `web/`: E2 b "Parchment opens" (hinge), E3 b "Nozzle" torch reveal (`web/src/scripts/torch.ts`, canvas veils), E4 b "Caught light" (one stage-space sweep over headline + cup). Fixes vs prototypes: seal print re-forms only while docking (no pop), the torch front overshoots the far corner (no lingering specks), torch ease power2.out instead of expo.out, veils built in 8 ms slices as the section approaches. Track 260→280svh (mobile 190→205) to give the parchment room — user approved picks (Claude's recommendation) — accepted
- 2026-12-18 — Printed menu (hi-res, 11 pages) is the menu source; facts from its cover (phone, hours, Instagram, GCash) replace the fabricated `hours`/`phone` placeholders, with open questions in `business.json.toConfirm`. Rice bowls keep their printed codes (RB1–RB10) as names, with the category giving the meat — user supplied the material — accepted
- 2026-12-18 — Interior photos: grade only (exposure, partial white balance, S-curve, slight warmth, vignette, crop), never retouch content; IMG_4829 (dining corner at night) is the Visit image, left column under the heading — user asked — accepted
- 2026-12-18 — Home below the hero redesigned (task 005): trio as one collection (shared crust line, one detail per caption, aligned bases, tinted washes + botanical line drawings), a dark "Explore the menu" entrance (View full menu → `?view=all`; Coffee / Other drinks / Food shortcuts), and the "See you at Seventeen." Visit section (arched interior, seal, one info block). The hero is untouched. Newsreader added as the sturdy serif for product names and category headings; Bodoni only for display ≥ 40 px — user brief — accepted
- 2026-12-18 — /menu IA: Coffee / Other drinks / Food → subcategory chips → exact source categories, mapped by category id in `web/src/menu-groups.ts`, with a build-time check that every category is mapped once. Hot Choco and Hot Matcha Latte stay in `hot-drinks` (Coffee › Hot), and Other drinks has a crossover chip. Global accent-insensitive search; URL state `group/sub/q/view`; legacy links mapped — Claude decided under the user brief — accepted
- 2026-12-18 — Café pin = plus code 4R4H+WMC (Kabacan, Cotabato), from the user. `business.directionsUrl` drives "Get directions"; `geo` stays a placeholder and is unused — user supplied — accepted
- 2026-12-18 — Below the hero and on /menu, the look matches the user's design reference (task 006): Cormorant Garamond 700 headings with italic accents, the reference palette (paper #fcf8ef, ink #351e16, spice #9a4825, gold #eac28e), eyebrow labels, arched washes, a dark footer. Supersedes task 005's Bodoni/Newsreader below the hero; Bodoni stays in the hero only — user said task 005 didn't match the reference — accepted
- 2026-12-18 — New hero first viewport (task 007, brief `references/websites/D17-Hero-Claude.md`): Cormorant headline ("Meet me at" ivory / *Seventeen.* caramel italic), location line, View menu + Explore the series, drink caption with the matcha sprig, visible header seal, nav Home / Menu / Visit us; controls in Jost (not the reference's DM Sans). The pinned motion stays as built (cup → crust → ring → parchment → seal docks into the header logo); only the rest pose is recomputed, and the brief's "cup lands on the center matcha" check becomes "the seal lands exactly on the header logo" — user decided — accepted

## 2026-12-18 — Deploy setup (Vercel via GitHub)
- Vercel project: Root Directory `web`, framework Astro (static), config in `web/vercel.json` (npm ci, build, `dist`, immutable cache on `/_astro/*`). Node 22.x via `engines`.
- The build reads `../data/*.json`, so keep Vercel's "Include files outside the root directory" setting on (default).
- `references/` is git-ignored: raw owner material, includes customers' faces. Local only.
- Every page gets `noindex, nofollow` while `business.placeholderFields` is non-empty. Production stays blocked until the placeholders are gone (hard rule).

## 2026-12-18 — First-load hero entrance
- One entrance implementation: `web/src/scripts/D17-Entrance.mjs` (Web Animations, fill backwards; base CSS is the resting hero). It runs inline after the hero markup so it precedes first paint; the GSAP scroll controller stays independent.
- `.cup-slot` is centred with margins instead of `translate(-50%,-50%)` so it forms no stacking context; this lets the shade (z1) sit over the cup and the rim glint (z2) over the shade, with hero text at z3.
- No `mix-blend-mode` on the glint: a screen-blended layer over the animating shade showed a lighter box in Chrome.
- `.sweep` now rests at opacity 0 (hero.ts drives it); before, an unmasked gold band showed whenever the cup image loaded late.

## 2026-12-19 — Scene controller for the hero (supersedes "direct scrub, no snap, no wheel interception" in task 008)
- Cause of the "unfinished transition" feel: the 160svh pin was pure scrub with no completion. 22 of 34 probed inputs stopped mid-scene.
- `web/src/scripts/scenes.ts` animates the real scroll position between two rests, hero (0) and series (1), so the choreography in `hero.ts`, anchors, reload and scrollbar are unchanged. No Lenis, Observer or ScrollTrigger snap: they don't separate a trackpad's inertia from a new push, or they act only after scrolling stops.
- The overhead crust is a passing beat, not a rest: it carries no text or action, and a stop would cost every visitor an extra gesture.
- Going up from content, one gesture stops at the series; the next one returns to the hero. Exception: touch flings run through and finish at the hero, because browsers don't let a page stop a native touch pan.
- "Explore the series" plays the scene instead of jumping.

## 2026-12-20 — Reduced-motion hero and phone rendering cost
- "The animation doesn't play on big screens" was `prefers-reduced-motion` (Windows Animation effects off), not width: the scene plays at 1366-3840. The bare crust/seal stills (`.frames`) are gone; reduced motion now shows the still hero, then the series, with a "Play the animation" button that runs the full scene on request.
- No animated filters, masks or layout sizes in the hero. Focus pull = crossfade to `plate-soft.webp` + a dim layer; crust cut-out baked into `top-cut.webp` (both from `web/scripts/hero-derivatives.mjs`); the light sweep is a transform; the seal resizes only each time it halves.
- On touch devices: no grain overlay, no caught light on the headline or cup, no moving rim highlight.
- Phones (touch, and the series fills the screen) draw the scene at a virtual position while the page stands still, then move the real scroll once at the end (`virtual` in `scenes.ts`, `show` in `hero.ts`). Suspected iOS cause: script-driven scrolling every frame. `open` waits for the end there, so layers are not rebuilt mid-flight. Desktop and tablets still scroll.

## 2026-12-20 — Hero on slow connections
- Bug (seen on an Android phone): scrolling before the hero loaded slid the series over an empty counter under an unreadable header, then the scene started and pulled the visitor back into the cup. Reproduce with `web/scripts/slow-qa.mjs`.
- `hero.ts` now takes over only at a rest (top, or at/below the series), where the still and animated versions look the same (`settled`). Between them the page stays a normal page. This replaces "an early scroll is completed".
- The cup is AVIF (WebP fallback) with a < 1 KB inlined blurred placeholder; the scene's images load right after the cup instead of after the whole page.
- On phones the series is at least one screen tall, so tall phones also get the non-scrolling scene.
