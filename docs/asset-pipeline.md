# Asset pipeline

## A. AI product photography (verified 2026-12-17)
Tool: Codex CLI 0.175 `codex exec`, built-in `image_gen` (ChatGPT login, no API key), invoked via the `/d17-photo` skill (`.claude/skills/d17-photo/`).
Test: matcha poster → ivory studio shot in ~1 min and ~18k Codex tokens, 1254×1254 PNG. Identity (cup, print, brûlée) was well preserved. Framing and background needed tightening (template updated).
Gotcha: `-i` takes several values, so pass the prompt on **stdin** (`... -i ref.webp - < prompt.md`).

Flow: product reference (+ approved style master, style-only) → versioned prompt file → candidate → Claude review against reference → user approval → `approved/` (immutable) → `scripts/photo_variants.py` → `web/` AVIF/WebP 480/800/1200 → `registry.json` tracks everything.
Rules: originals are read-only. Never overwrite approved masters. `ownerVerified=true` is required before public use. Generate only the variants a page uses.
Native resolution is ~1.25K. Fine for menu cards. Hero/wide images may need a sharper source photo or an upscale. Evaluate per use.

Priority: (1) matcha studio-ivory → becomes the **style master** once approved; (2) eggspresso + cocoa same style; (3) dark cinematic versions of the trio for the hero (if 2.5D wins); (4) ~10–15 menu items the owner highlights, which needs their photos.

## B. Blender procedural 3D (feasibility)
Starter kit: `studio/blender/generators/starter_build.py` (Blender 4.3, numpy-procedural textures, seal-sampled print) → `d17-trio.glb` (4.1 MB) + `D17-preview.png`.
Starter render critique: the cups are too squat and wide versus the posters. The brûlée reads as cinnamon dust, not a glassy amber crust. The rim has a sparkly artifact. Cocoa streaks are too regular. The board is fine. Usable as a grey-box, not as a hero.

| Element | Procedural feasibility | Plan |
|---|---|---|
| Tapered cup, rolled rim, ridged base | high | parameterized lathe (profile curve: height, top/bottom Ø, rim radius, ridge count) |
| Curved print decal | high | separate decal mesh/UV from clean SVG artwork (owner) |
| Clear plastic | medium (real-time) | MeshPhysicalMaterial transmission on tier 2; faked rim highlights on tier 1 |
| Liquid streaks, cream layer | medium | baked textures. AI-generated tileable textures (Codex image_gen) + procedural masks |
| Brûlée crust | medium | AI-generated seamless crust texture + normal/height from luminance |
| Ice, condensation | medium-low | normal-map droplets; skip ice (not visible in the references) |
| Board, coaster | high | octagonal coaster matches the posters |

Loop: script → low-sample preview (Eevee or Cycles at 8 spp, 640px) → Claude inspects → refine → final bake → glTF → `gltf-transform optimize` (meshopt, KTX2) → browser test.
**Blocker:** Blender is not installed. Proposed: portable Blender 5.3.1 zip into `.tools/` (gitignored, no installer, no admin). Needs user approval (auto mode blocked the download).
