# Task 003: Astro foundation + `/menu`

## Objective
Create the real site in `web/` (Astro, static output) with the design tokens, fonts and layout shell, and build a complete, standalone `/menu` page from `data/menu.draft.json`. The home page `/` is a stub for now (the hero is ported in a later task).

## Read first
`AGENTS.md`, `docs/technical-architecture.md` (stack, budgets), `docs/creative-direction.md` (palette, type, Avoid). Data: `data/menu.draft.json`, `data/business.json`.

## Files you own
`web/**` only. Read `data/` at build time (import the JSON; do not copy or edit it). You may copy `experiments/e01-hero-bakeoff/public/seal.webp` into `web/public/`.

## Stack
Astro 7 (Node 22, `.nvmrc` at repo root), TypeScript strict, `output: 'static'`. Plain CSS with custom properties and `@layer` (reset, tokens, base, layout, components). No Tailwind, no UI kit, no React needed for this page (React integration may be added now for later islands, but `/menu` ships **no framework JS**). Fonts: `@fontsource-variable/bodoni-moda` (opsz axis) and `@fontsource-variable/jost`, latin subset only, `font-display: swap`, preload the Jost file. Allowed deps: astro, @astrojs/react, react, react-dom, the two fontsource packages, @playwright/test (dev). Anything else: justify it in the report.

## Tokens (`web/src/styles/tokens.css`)
Colors: `--roast #171411` (text), `--cream #FAF6F0` (page), `--oat #EFE2D2` (sticky bar / quiet surfaces), `--ivory #F3EBDF`, `--espresso #603527` (rules, active state, links, focus ring). Product accents (`--amber #D98A2E`, `--matcha #7DB04A`, `--cocoa #5A3A33`) are defined but **not used in UI chrome**.
Type: `--display: 'Bodoni Moda Variable'` (only ≥ 28 px, `font-optical-sizing: auto`), `--text: 'Jost Variable'`. Body 17 px / 1.5. Prices: `font-variant-numeric: tabular-nums lining-nums`.
Space scale 4/8/12/16/24/32/48/64/96. Layout: content max 1200 px, gutters `clamp(16px, 4vw, 48px)`. No border-radius on anything except focus outlines. No shadows, no gradients.

## Shell (`BaseLayout.astro`)
Skip link. Header: seal image (32 px, `alt=""`) + wordmark "De Seventeen Brew Haven" in Jost, and links "Home" and "Menu" (`aria-current` on the active page). Footer: name, address from `business.json` (street, district, city, province), Facebook link. **Dev banner**: while `business.json.placeholderFields` is non-empty or any menu item has `placeholder`, show a thin top banner "Preview build: some prices and details are placeholders." (computed at build time, not hardcoded).

## `/menu` design
The page reads like the printed menu, not an app. One bold element: the group names.

```
[header]
Menu                                   (Bodoni, ~56–96px, left aligned)
Prices in pesos. Sizes are shown as columns.   (one line, Jost)
┌ sticky bar (oat) ──────────────────────────────────────────┐
│ [Search the menu.................]  (label: "Search")       │
│ All  Coffee  Hot drinks  Specials  Frappes  …  (groups)     │
│ (when a group is active:) its categories as a second row    │
└────────────────────────────────────────────────────────────┘
Coffee                                (Bodoni, clamp(40px, 9vw, 112px), espresso hairline above)
  Premium Iced Espresso     Medium  Large      ← size headers, once per category
  Specialty bean (note, muted)
  Americano                    ₱75    ₱85
  Café Latte                   ₱85    ₱95
  Spanish Latte                ₱90   ₱100
```
- Desktop ≥ 900 px: inside a group, categories flow in two columns (CSS grid, each category a block that does not break). Mobile: one column.
- Each category is a real `<table>` (caption = category title, `<th scope="col">` per size, `<th scope="row">` item name). Size columns = the union of sizes used in that category, in first-seen order. A missing size → empty cell. `Single` → column header is visually hidden (single price column without a label). A null price → empty cell, **never ₱0**; if an item has no prices at all, show no price.
- `description` shows under the item name, smaller and muted. Category `note` shows under the caption. Category `options` (overload sandwiches) and `refreshersAddOnsPHP` (under the Refreshers group) render as a short "Add-ons" list with prices.
- Items with `placeholder` get a small visible marker "unverified" next to the price (dev-only, removed when the data is clean). Do not show anything for `pinOnPoster` (meaning unconfirmed).
- The three Spanish Lattes (premium iced espresso, iced coffee, hot drinks) must stay distinct: they live in their category tables, and in search results each one shows its category.
- No uppercase eyebrow labels, no pills with backgrounds, no cards, no icons. Filters are text buttons; the active one gets an espresso underline (2 px) and `aria-pressed="true"`. Minimum hit area 44×44.

## Behaviour (progressive enhancement)
- **Without JS:** the whole menu renders; the group row is a list of anchor links to `#group-<slug>` (jump nav). The search input is not shown (or is disabled with no false affordance).
- **With JS** (one small inline/bundled vanilla TS module, target ≤ 5 KB gz): group links become filters (show one group, "All" shows everything); the category row appears for the active group and filters further. Search matches item name, description, category title and group name, accent/case-insensitive ("cafe" finds "Café", "frappe" finds every item in the Frappé categories). Search and filters combine. Hide empty categories and groups. Live region announces "N items". Empty state: `Nothing on the menu matches "<q>".` plus a "Clear search" button.
- State in the URL (`?q=…&group=…&cat=…`, `history.replaceState`), restored on load; back/forward work.
- Sticky bar must not cover anchor targets (`scroll-margin-top`). No layout shift when JS takes over.
- Respect `prefers-reduced-motion` (there should be almost no motion anyway; no entrance animations).

## Home stub
`/` : the shell plus a heading "Meet me at Seventeen." (Bodoni) and a link "View the menu" to `/menu`. Nothing else.

## Scripts
`web/package.json`: `dev`, `build`, `preview`, `test` (Playwright). Add `web/tests/menu.spec.ts` covering: 167 items rendered; three distinct Spanish Latte rows each with its category; no text "₱0" anywhere; search "cafe" finds Café Latte; search "spanish" returns 3 rows; group filter "Matcha" hides Coffee; URL state restores; JS disabled shows all groups and the anchor nav; no horizontal overflow at 360 px.

## Acceptance criteria
1. `npm run build` passes with zero warnings that matter; `npm test` passes.
2. `/menu` HTML works with JS disabled; the enhancement script is ≤ 5 KB gz; total `/menu` transfer (HTML+CSS+fonts+JS) ≤ 250 KB.
3. Lighthouse mobile on the built `/menu`: performance ≥ 95, accessibility ≥ 95. Try `npx lighthouse` with Playwright's Chromium (`CHROME_PATH`); if Lighthouse cannot run in the sandbox, say so and report what you measured instead.
4. No business facts invented; every price and name comes from the JSON.

## Report back (compact)
Changed files (tree summary) · decisions · commands + results (build, test, Lighthouse numbers, sizes) · open issues. Leave a preview server running on port 4321 (`npm run preview -- --port 4321`) and give its PID. No code dumps.

## Result
- Added `web/` with Astro 7 static configuration, strict TypeScript, package lock, shared layout, local fonts, optimized seal, layered CSS, home stub, menu, vanilla filters and Playwright tests. Both JSON files remain unchanged.
- All 167 items render in 23 tables across 11 groups. White bread's zero surcharge displays as included. Offscreen sections use CSS content visibility. Playwright 1.64 matches the installed Chromium.
- `npm run build` passed without warnings. `npm test` passed 6/6, including disabled JS and 360 px overflow. Final mobile `npx lighthouse` scored 100 performance and 100 accessibility, with 0.7 s LCP, 30 ms TBT and 0.0025 CLS. The report was saved before closing the stalled Lighthouse runners.
- Inline JS weighs 936 B gzipped. HTML including CSS and JS weighs 6,745 B gzipped. Latin fonts total 72,836 B. Lighthouse measured 84,379 B transferred overall.
- Evidence in `web/.astro/qa/` includes `lh.json`, `menu-360.png` and `menu-1200.png`. Preview running at http://localhost:4321/menu via `npm run preview -- --port 4321` (listener PID 16992).
- Deployment remains blocked pending owner verification of placeholder business details and prices.
