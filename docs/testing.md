# Visual QA

Tool: Playwright (headless; MCP available in Claude Code; `@playwright/test` project-local once `web/` exists). Screenshots go to `test-results/` (gitignored). Inspect them, don't just assert.

Viewports: 360×800, 390×844, 430×932, 768×1024, 1366×768, 1440×900, 1920×1080.
Scroll checkpoints (hero timeline): load, 0, 25, 50, 75, 100 %, reverse to 0, fast fling, reload at 50 %, direct `/#menu` and `/menu`.
Modes: reduced motion · WebGL disabled · Save-Data/slow 4G · keyboard only · cold cache.

Per pass, check: composition, type overlap, masks/stacking, horizontal overflow (`scrollWidth > innerWidth`), CLS, console errors, failed requests, asset weight vs budget, fps (trace on 4× CPU throttle).
Definition of done for visual work: inspected screenshots at every checkpoint × {390×844, 1440×900} minimum, issues fixed and re-shot. Real-phone check before launch.
