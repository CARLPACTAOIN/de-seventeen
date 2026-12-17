# D17 — De Seventeen Brew Haven

Real café website (Kabacan, North Cotabato, PH) and flagship creative-dev portfolio piece.
Owner of the project: the user (creative director / product owner). Claude: lead dev, art director, orchestrator. Codex: heavy implementation.

## Start of every session
1. Read `docs/progress.md` (state, next action) — then only the doc the task needs.
2. Do not re-run research already recorded in `docs/`. Append, don't repeat.
3. End of session: update `docs/progress.md`; log durable choices in `docs/decisions.md`.

## Docs map
- `docs/brief.md` — business facts, verified vs unverified. **Never invent** prices, hours, history, testimonials, bestseller claims.
- `docs/creative-direction.md` — concept, brand analysis, palette, type.
- `docs/motion-design.md` — motion tokens and rules.
- `docs/technical-architecture.md` — stack, loop/scroll ownership, perf budgets.
- `docs/asset-pipeline.md` — AI photography + Blender pipelines, registry rules.
- `docs/testing.md` — visual QA matrix. `docs/roadmap.md` — phases + acceptance criteria.

## Hard rules
- Originals are read-only: `D17-AI-Starter/`, `references/**`. Never overwrite an approved master in `studio/photography/approved/`; version instead (`.v2`).
- Menu source of truth: `data/menu.draft.json` until owner verifies. Business facts: `data/business.json`. Fabricated placeholders (user-approved) are flagged there and in the menu (`placeholder`); never deploy while any remain. Null price ⇒ show nothing, never ₱0. Keep similarly named items distinct by category + id.
- No paid APIs, no API keys, no unofficial auth. Codex image generation uses the built-in `image_gen` tool only (ChatGPT subscription).
- Consult the user before: creative-direction changes, scope changes, paid tools, destructive ops, deploys, publishing business info.
- Machine is weak (i5-1135G7, 8 GB RAM, MX330 2 GB). One heavy process at a time. Blender previews at low samples first.
- Visual work is not done until rendered and inspected in a browser (Playwright) at the checkpoints in `docs/testing.md`.

## Claude ↔ Codex
See `AGENTS.md` (shared rules) and the "Collaboration" section of `docs/technical-architecture.md`.
Delegate substantial implementation / Blender scripting / shaders / test suites to `codex:codex-rescue`; keep art direction, integration, review here. Image generation: `/d17-photo <product>` skill.
