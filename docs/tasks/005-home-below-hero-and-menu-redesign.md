# Task 005: Home below the hero + /menu redesign

Source brief: the user's "Redesign the De Seventeen homepage below the hero and the dedicated menu" (2026-12-18). Visual starting point: `references/websites/D17-Design-Reference.html` (read-only; serve it with `python -m http.server` from that folder, `file:` is blocked in Playwright). Its header is only a view switcher. **Never copy its data, prices, contact details, category mapping, crops or sample logo.** Design-only reference.
Before screenshots (current site): `web/.astro/qa/redesign/before-*.png` (made with `web/scripts/qa-shots.mjs before`).

## Read first
`AGENTS.md`, `CLAUDE.md` hard rules, `web/src/pages/index.astro`, `web/src/styles/home.css`, `web/src/pages/menu.astro`, `web/src/menu.ts`, `web/src/styles/menu.css`, `web/src/layouts/BaseLayout.astro`, `web/src/components/AddOns.astro`, `web/tests/*.spec.ts`, `data/menu.draft.json`, `data/business.json`.

## Do not touch (hero)
`web/src/scripts/hero.ts`, the `.track` / `.stage` / `.frames` markup and `<noscript>` in `index.astro`, every hero/track/stage/frames/dock/header rule in `home.css` and `BaseLayout.astro`. Pin length, spacer, triggers, timing, stacking and the seal-to-nav dock stay exactly as they are. The hero cup does **not** land on a trio product (the seal docks into the nav), so no landing target is involved. Keep `#series`'s vertical position relative to the end of the track identical (it overlaps the end of the pin): record `#series` top minus `.track` bottom before your change and assert it is unchanged after (add this to `home.spec.ts`). The existing torch reveal (`torch.ts`, user-approved Phase 6 pick) stays on the series heading + the three trio images; re-wire it to the new markup if selectors change. Add no other entrance motion.

## Design tokens (add to `tokens.css`, keep existing ones)
- Paper `--cream #faf6f0` (existing). Ink `--ink #2b1d17` (deep coffee) for text on paper. Burnt caramel `--caramel #9c4a22` (highlights, links, prices on paper; verify ≥ 4.5:1 on cream). Muted gold `--gold #c9a56b` (text/lines on dark). Dark espresso `--night #2a1913` → `#3b2419` for the menu-entrance section.
- Type: Bodoni Moda (`--display`) **only** for short display moments ≥ 40 px: "The Egg Brûlée Series", "Explore the menu", "See you at Seventeen.", the /menu page title. Product names (trio), /menu category headings and the entrance's three labels use a sturdier serif: add `@fontsource-variable/newsreader` (`--serif`, weight 500–600, latin + latin-ext subsets only, `font-display: swap`). Jost (`--text`) for body, prices, controls, hours, descriptions. Body 16 px minimum (18 px on wide screens fine), line-height ≥ 1.5. Prices: `font-variant-numeric: tabular-nums lining-nums`.
- Avoid the generic tells: no all-caps tracked eyebrows above every heading, no single-italic-word accent in headlines (the reference does both; don't), no `→` glued to link text, no card borders, no repeated badges.
- Touch targets ≥ 44 × 44 px. Focus ring: 2 px solid `--caramel` (on dark: `--gold`), 3 px offset, on `:focus-visible`. New motion = hover/focus feedback only (≤ 200 ms colour/underline/translate ≤ 2 px), none under `prefers-reduced-motion`.

## Home
### 1. Trio = one collection (`#series`)
- Heading "The Egg Brûlée Series" with one shared line directly under it that explains the crust once: "Three iced drinks under egg cream and a crust of torched sugar." (Copy describes only what's visible in the photos; owner still to confirm.)
- Captions, one distinguishing detail each (no crust repeat): Vietnamese Eggspresso: "Bold espresso under the cream." Matcha Egg Brûlée: "Earthy matcha with milk." Cocoa Egg Brûlée: "Cocoa with chocolate streaks." Names in `--serif`; price in Jost caramel, from data (null ⇒ render nothing).
- Three equal columns on desktop with **aligned cup bases, names and prices** (same image box, `object-fit: contain`, `object-position: bottom`; normalize each cutout's visual scale if the PNG paddings differ). Remove whatever draws thin lines into the cup bottoms. Keep the transparent cutouts and their natural contact shadows; no panel borders.
- Behind each cup a low-contrast wash (soft arched/radial shape, no edge line): caramel, matcha, cocoa tints at ~10–18% on paper. Small hand-authored inline SVG botanical line drawings (coffee-cherry sprig, tea leaves, cacao pod), 1.25 px caramel strokes at ~60% opacity, placed just outside each cup silhouette, `aria-hidden`.
- Phones (< 640 px): all three visible as stacked rows, image left (~40%) + caption right, no carousel, no horizontal scroll.

### 2. Menu entrance (replaces `.index`: no category inventory, counts or "from" prices)
- Full-width dark espresso section (`--night` gradient). Echo the hero's wood and warm light: a warm radial light from upper left over a darkened, blurred, low-opacity wood texture (reuse a downscaled crop of `src/assets/hero/plate.webp` or `wide.webp` via `astro:assets`, ≤ 30 KB, or pure CSS if that reads well). The woven motif from the printed menu, redrawn as a hairline SVG pattern band (≤ 10 px, gold ~35%), **only at the top seam**.
- Left: "Explore the menu" (Bodoni, ivory) + a prominent "View full menu" link styled as a pill button (ivory on dark) → `/menu?view=all` (every category listed). Right: three links, each a line illustration (inline SVG, gold stroke: hot cup, iced glass, sandwich) + always-visible label in `--serif`: Coffee → `/menu?group=coffee`, Other drinks → `/menu?group=other-drinks`, Food → `/menu?group=food`. Whole tile clickable, ≥ 44 px, hover = illustration lifts 2 px + label underline. Phones: the three tiles in a row of three (labels visible) or a stacked list, button full width.

### 3. Visit = closing invitation (`#visit`)
- Heading "See you at Seventeen." (answers the hero's "Meet me at Seventeen.").
- `dining-corner.jpg` large (≈ 55% of the content width on desktop, full content width on phones), softly arched top crop (`border-radius: 50% 50% 0 0 / 28% 28% 0 0` or similar), object-position keeping the spiral hanging lamp and the lit logo sign in frame. The existing round seal (`src/assets/hero/seal.webp`) overlaps the arch's lower right, ~110–140 px, decorative (`alt=""`).
- One info block: address, hours (computed as now, incl. "Closed Sundays"), phone (`tel:` link), service options from `business.services`. Actions: "Get directions" → `https://www.google.com/maps/search/?api=1&query=` + the URL-encoded address string from `business.address` (do **not** use `business.geo`, it is a placeholder), and keep "Message us on Facebook" (`business.messenger`). No invented order flow.
- Keep the preview banner and every unverified state as they are. If `BaseLayout`'s footer repeats the address/hours, remove that duplicate (footer keeps brand + social links only).

## /menu
### Information architecture (decided; build exactly this)
Broad groups (sticky tabs) → subcategories (chips) → source categories (exact `title` as heading). Map by category `id` in one config object in `src/menu-groups.ts` (or similar), never by title:
- **Coffee**: Iced (`premium-iced-espresso`, `iced-coffee`) · Hot (`hot-drinks`) · Egg Brûlée & Oat (`vietnamese-egg-brulee-series`, `oat-haven-series`) · Frappes (`espresso-based-frappe`)
- **Other drinks**: Matcha (`matcha-series`) · Milk tea (`milktea`, `milktea-frappe`) · Cream frappes (`cream-base-frappe`) · Refreshers (`flavored-soda`, `lemonade-soda`, `yogurt-series`, `fresh-fruit-smoothie`) · Haven & bottles (`haven-series`, `iced-pitcher`, `bottled-softdrinks`) · plus a "Hot choco & matcha" chip that jumps to Coffee › Hot (Hot Choco and Hot Matcha Latte live in `hot-drinks`)
- **Food**: Snacks (`solo-snacks`, `barkada-snacks`) · Waffles (`waffles`) · Sandwiches (`sandwich`, `overload-sandwiches`, `sandwich-combo`) · Rice meals (`rice-meals`, `rice-bowl-chicken-tocino`, `rice-bowl-beef-tapa`) · Shawarma & pasta (`shawarma`, `pasta`)
- Plus a "Full menu" view (`?view=all`): all groups/categories in order (this is also the print view; keep any existing print CSS).
- A build-time check (throw in the Astro frontmatter) that every category id in the JSON is mapped exactly once, so a new category can't silently disappear.
### Layout
- Compact top: title "Menu" + global search on one row (desktop), stacked on phones; target first item row visible at 390×844 without scrolling past more than ~45% of the screen.
- Sticky bar under the header: group tabs, then that group's chips (horizontal scroll with fade on phones is OK for chips only; tabs always fit). `/menu` with no params lands on Coffee › Iced.
- Source categories of a chip side by side at ≥ 1100 px (Premium Iced Espresso | Iced Coffee). Odd last block or a single category: centred, `max-width ~ 760px`. No empty half-pages. Single column < 1100 px.
- Size columns: only sizes the category actually uses; headings in full words ("Regular", "Medium", "Large"), sticky inside the category (`position: sticky` under the sticky bar) so they stay visible in long lists. Categories whose items are mostly single-price get one unlabeled price column; items with several sizes there show inline labelled prices (e.g. Flavored Fries "Medium ₱50 · Large ₱60"). A missing size in a multi-size table = a quiet en dash with `aria-label="Not offered"`; never ₱0, never a grid of empties. Names wrap; modest separators; tabular figures; all prices of a row on that row.
- Preserve: descriptions, notes (category `note`), add-ons (`AddOns.astro`, `refreshersAddOnsPHP`, `foodAddOnsPHP`), options/variants, "New" marker, placeholder flags, stable `data-id` per item and `id` per category.
### Search
- Global across all categories from any view; results grouped under exact source category titles, in menu order. Normalize: NFD + strip diacritics, lowercase, collapse/ignore spaces and punctuation (so "creme brulee", "brûlée", "milktea", "spanish  latte" all match). When an item name occurs in more than one category, show the source category title beside the name (compute at build).
- Clearing (button or empty input or Esc) restores the previous group/chip and scroll position. Empty state: "Nothing matches “…”." + a "Clear search" button + a "Browse the full menu" link.
### URL + history + keyboard
- State in the URL: `?group=&sub=&q=` and `?view=all`. Group/chip clicks `pushState`; typing `replaceState` (debounced). Back/Forward restore state. Map legacy links: old `?group=<old group slug>&cat=<category id>` and `#group-<old slug>` hashes → the new group/sub containing that category. Category deep link `#<category-id>` scrolls to it in the right group.
- Tabs/chips are real links or buttons with `aria-current`/`aria-pressed`; Tab order: search → tabs → chips → content; no focus traps. Works without JS: all categories render server-side in order (JS then filters).

## Acceptance (prove each in tests or the harness)
1. Hero unchanged: `hero.ts` and hero CSS/markup diff-free; `#series` offset assertion passes; existing home tests pass.
2. Every item in `data/menu.draft.json` (186 / 28 categories, counted live) is rendered once in `?view=all` with identical prices per size, all options/add-ons; test compares DOM to JSON. No "₱0" anywhere.
3. Search "Spanish Latte" shows Premium Iced Espresso (₱90/₱100), Iced Coffee (₱39/₱55/₱65), Hot drinks (₱95) — whatever the JSON says, asserted against JSON. "creme", "brulee", a long sandwich name, "flavored fries" (inline Medium/Large) all work. Clear restores the view; Back works.
4. Home shortcuts land on the right group; "View full menu" shows all 28 categories.
5. No horizontal overflow at 320, 390, 768, 1440 on both routes; touch targets ≥ 44 px for new controls; visible focus; reduced motion = no new motion.
6. `npm run build`, `npx tsc --noEmit` (or `astro check` if configured) and `npm test` all pass. Home JS budget unchanged (no new JS on home).
7. After screenshots: run `node scripts/qa-shots.mjs after` (update the script for the new section ids if needed).

## Report back (compact)
Changed files, decisions you had to make, test results (counts), anything not done and why. No code dumps.

## Result
Implemented and verified on 2026-12-18. No commit.

- Changed `web/src/pages/{index,menu}.astro`, `web/src/layouts/BaseLayout.astro`, `web/src/styles/{home,menu,tokens}.css`, `web/src/{menu,menu-groups}.ts`, both Playwright specs, `web/scripts/qa-shots.mjs`, the npm manifest and lockfile, and this result. Added the requested local Newsreader font. Playwright config and source data are unchanged.
- Preserved the hero script, markup, noscript, header and hero CSS by SHA-256 comparison. Measured series top minus track bottom before and after at −151.90625 px for 320/390/768 × 844 and −162 px for 1440 × 900. No new home JS. Home bundle measured 47,806 bytes gzipped.
- Used the existing plate for a 2 KB texture. Caramel on cream measures 5.71:1. Search treats “creme” and “creme brulee” as aliases for the Egg Brûlée series because the literal term is absent from the data. Preserved source size names, including Whole/Half and Swakto/Mismo.
- Follow-up: Get directions now uses `business.directionsUrl` for the supplied plus code, superseding the address search. `home.spec.ts` asserts the exact href. No placeholder coordinates are used. Screenshots below predate this link-only update.
- `npm run build` passed (2 pages). `npx tsc --noEmit` passed. Plain `npm test` passed 15/15 with one worker on 4321, including DOM comparison of all 186 items across 28 categories, prices and options. `node scripts/qa-shots.mjs after` produced 16 inspected screenshots in `web/.astro/qa/redesign/after-*.png`. Both preview ports were checked free afterward.
- No outstanding implementation work. Preview and unverified flags remain pending owner confirmation, including the draft drink copy and prices.
