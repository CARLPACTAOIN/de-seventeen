# Creative direction (draft v0, awaiting user approval)

## Brand analysis (from `references/branding/seal.png`, cup print, posters)
- **The mark is the idea.** The "17" pairs a high-contrast didone "1" (ball terminal, hairline flag) with a geometric "7". The 7's crossbar is a takeaway lid labelled DONA'S with a straw, and its stem drops as a separate slash. The logo already holds a cup, a lid and a gesture.
- **Three type voices:** a didone numeral, a handwritten sienna script ("de seventeen"), and wide-tracked geometric caps ("BREW HAVEN").
- **Seal:** an espresso-brown ring around marbled parchment that warms to caramel at the bottom. That gradient is the brand's own "dark to cream" transition.
- **Posters (Egg Brûlée series):** near-black counter, honey wood, warm slatted backlight, a swash-italic display serif and small tracked caps. Note that the posters' rounded caption "pills" are exactly the generic UI device we avoid.
- **Products:** clear cups make the drink the color field: espresso brown with chocolate streaks, matcha green with milk streaks, cocoa mauve-brown. Every drink is capped by an ivory cream layer and an amber brûlée crust.

## Concept
Working line: **"Meet me at Seventeen."** Keep it. It is an invitation, and it fits a student hangout. A line alone isn't a motion idea, though. Proposed organizing metaphor:

### Recommended: "Torched" (brûlée as the motion language) + "rim to seal" (the structural hinge)
- Caramelization (heat turning white sugar amber) is the café's signature act. Reveals behave like heat: an amber, grain-edged wipe instead of generic fades. Highlights "catch" like torch glints. The dark scene **cools** into cream paper.
- Hinge: the camera rises over the cup, the round rim and brûlée disc match-cut to the round seal, and the site turns from Cinematic Dark into Warm Editorial. It plays in reverse on scroll-up.
- Used sparingly: one signature reveal and one hinge. Everything else is quiet editorial motion.

Alternatives considered:
- **A. "Table for three"** (starter brief): a continuous dolly across the trio. Strong and literal, but risks feeling like a product configurator. Five camera stops in about 150vh is too many. **Kept but shortened:** establish → focus one cup → top-down → seal.
- **C. "The 7 is a cup":** logo-led. The 7's lid fills with each category's color. Too small for the hero, but **adopted as a micro-detail** for the menu category indicator.

### Challenge to the original idea
A fully real-time, photoreal 3D trio is the riskiest and least certain part of the brief. Transparent plastic, streaked liquid and a brûlée crust are hard to make convincing in WebGL on phones, and a CG cup beside real photos can look uncanny. Before committing, run **Experiment 1 (hero bake-off)** in `roadmap.md`: real-time 3D against a 2.5D photographic scene (AI-generated layered stills with depth parallax, focus-pull shader and light sweep). Pick the winner by rendered evidence.

## Environments
| | Cinematic Dark | Warm Editorial |
|---|---|---|
| Ground | Roast Black #171411, counter speckle | Vanilla Cream #FAF6F0 / Oat Milk #EFE2D2, restrained paper grain |
| Type | Ivory #F3EBDF display, caramel accents | Espresso #603527 / Roast Black text |
| Light | warm key from the left, deep brown shadow | flat daylight, no drop shadows |
| Motif | slatted backlight, wood board | woven pattern (from printed menu) as a hairline border; seal |

Palette: the user's proposal holds. It matches the seal ring (espresso) and the parchment. Additions, **product accents only** (never UI chrome): Brûlée Amber ~#D98A2E, Matcha ~#7DB04A, Cocoa ~#5A3A33. Contrast is checked in Phase 7.

## Type (decided 2026-12-17, via the ui-ux-pro-max + frontend-design guidance)
- **Display: Bodoni Moda** (variable `opsz` 6–96, `wght` 400–900, OFL). It is the only candidate tied to the real brand: its didone shapes echo the logo's "1". The `opsz` axis thickens hairlines at smaller sizes, which removes the legibility risk on the dark scenes. Use it for display only, at 28 px and up, with `font-optical-sizing: auto`.
- **Text/UI/prices: Jost** (Futura-like, matches "BREW HAVEN"). Body 16 px or larger, line-height 1.5. Prices use `tabular-nums`.
- Rejected: Instrument Serif (Google Fonts popularity #27; currently a template default, too generic) and Fraunces (#65; its soft "warm cream serif" look is the AI-page cliché and has no tie to the mark). Playfair + Inter, the database's default luxury pairing, is generic for the same reason.
- Script: never faked. Use the real "de seventeen" lettering as SVG.
- Treatment rules (frontend-design guidance): **no** italic or colored accent on a single headline word (the specimen's "*Seventeen.*" is a known tell, so drop it). The headline itself is the design element, e.g. type set against the cup or interacting with the numeral 17. Tracked caps appear only in the brand's own "BREW HAVEN" lockup, not as eyebrow labels on every section. No "→" glued onto every link.
- The Warm Editorial cream + high-contrast serif combination is a common AI default. Here it is justified by the brief and the printed menus, so the uniqueness has to come from the brand-specific type treatment and the photography, not from the palette.

## Avoid
Generic rounded cards, glass, blobs, gradients without a source, pills and badges, icon grids, centered-everything, sections designed as unrelated exercises.
