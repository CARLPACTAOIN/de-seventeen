# AGENTS.md — shared instructions for Codex and other coding agents

Project: website for De Seventeen Brew Haven (D17), a café in Kabacan, PH. Premium, cinematic, but a real customer site first.
Read `docs/progress.md` first, then only the docs your task names.

## Ownership
- Claude (orchestrator) sets requirements, art direction and acceptance criteria, and reviews your output visually.
- You implement exactly the scoped task. Do not edit files outside the paths listed in the task. If you must, stop and report.
- One agent edits a file at a time. Do not reformat unrelated code.

## Rules
- Never modify: `D17-AI-Starter/**`, `references/**`, `studio/photography/approved/**`, `MASTER_PROMPT`.
- Never invent business info (prices, hours, claims). Menu data lives in `data/`.
- No new dependencies unless the task allows it; justify any you add.
- No paid APIs or API keys. Image generation: built-in `image_gen` tool only; save outputs as new versioned files (`*.v2.png`), never overwrite.
- Blender: run headless (`blender --background --factory-startup --python-exit-code 1 --python <script>`), preview at low samples/resolution first, write outputs only under `studio/blender/output/` or `studio/renders/`.
- Machine has 8 GB RAM / 2 GB VRAM: no parallel heavy jobs.

## Web code conventions (once `web/` exists)
- TypeScript strict. One render loop (see `docs/technical-architecture.md`). Every effect must respect `prefers-reduced-motion` and work without WebGL.
- Dispose GPU resources on unmount. No layout shift; no horizontal overflow.

## Report back (compact)
Changed files · decisions made · commands run and their results · screenshots taken (paths) · open issues. No code dumps.
