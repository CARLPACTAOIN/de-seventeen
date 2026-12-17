# Roadmap

The phases are reorganized from the master prompt. Experiments come before commitment, and the menu ships early because it is the most useful part for customers and independent of 3D.

| # | Phase | Depends on | Acceptance criteria |
|---|---|---|---|
| 0 ✅ | Environment + AI workflow | — | ✅ repo, docs, skills, Codex image gen, Blender 5.3.1, Node 22, Codex network config, Playwright harness |
| 1 ◐ | Research + brand direction (concept + type decided; reference analysis still thin) | 0 | Reference board (`references/websites/README.md`) with ≥10 analyzed sites. Type specimen page (3 pairings) rendered. Concept chosen by user |
| 2 ✅ | Photo style master | 0 | Matcha studio-ivory approved by user → style master. Eggspresso + cocoa in matching style, reviewed |
| 3 ✅ | **E1 Hero bake-off** (2.5D photo won; v3 built) | 0, 2 | Same move (establish → focus → top-down → rim-to-seal) built (a) real-time 3D, (b) 2.5D photographic. Each screenshotted at 5 checkpoints × 2 viewports, fps on 4× throttle, payload measured. User picks |
| 4 ◐ built, user review pending | Foundation + `/menu` | 1 | Astro app, tokens, fonts, layout grid. `/menu` from JSON: group + category filters, search incl. category, multi-size prices, null price hidden, both Spanish Lattes distinct, works without JS (filters enhance). Lighthouse mobile ≥ 95 perf/a11y |
| 5 ⏸ | Blender cup generator v2 (parked) | 0 (Blender) | Parameterized cup matching posters' silhouette. One convincing matcha cup before duplicating. GLB ≤ 1.5 MB after optimize |
| 6 ✅ picks integrated (B/B/B) | E2–E4 motion prototypes | 3 | Dark→cream hinge, torch reveal, type × object interaction. Each isolated in `experiments/`, judged on rendered evidence |
| 7 | Home experience | 3, 4, 6 | Hero + discovery + editorial sections integrated. Tiers 0–2 working. Full testing.md matrix passes |
| 8 | Story, gallery, visit | owner content | Only owner-verified facts. Map link, hours, contact |
| 9 | Responsive + perf + a11y | 7 | Budgets in technical-architecture.md met. WCAG 2.2 AA. Reduced-motion + no-WebGL paths reviewed |
| 10 | QA + deploy prep | 9, owner sign-off | Real-phone check, owner approves all business info, user approves deploy |

## Experiment 1 detail (recommended first creative experiment)
**"One cup, two ways."** Matcha only, `experiments/e01-hero-bakeoff/` (Vite, throwaway).
- (a) R3F: improved cup GLB (starter GLB until Blender is available), physical transmission, HDRI-free studio lights, focus-pull DoF, scroll-scrubbed camera.
- (b) 2.5D: AI-generated dark cinematic stills split into layers (background, board, cup cutout, top-down), depth-parallax and blur-focus shader, light-sweep pass, cross-dissolve to the seal.
- Judge: realism, brand fit, fps on a throttled mid phone, payload, authoring cost per new product.
