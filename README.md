# D17 — De Seventeen Brew Haven

Website and creative-development project for a café in Kabacan, North Cotabato.
Status and next steps: `docs/progress.md`. Agent rules: `CLAUDE.md`, `AGENTS.md`.

## Where things go
- `references/` holds original business materials (read-only): `branding/`, `photography/originals/`, `menu/`, `interior/`, `websites/`.
- `data/` holds the menu data. `studio/` holds AI photography and Blender work. `experiments/` holds throwaway prototypes. `web/` is the site (Phase 4).

## Commands
- AI product photo: in Claude Code, `/d17-photo <product-id> [variant]`.
- Web variants of an approved photo: `python scripts/photo_variants.py studio/photography/approved/<file>.png`.
