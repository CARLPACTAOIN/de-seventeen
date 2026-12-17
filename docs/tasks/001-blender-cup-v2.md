# Task 001: Parameterized D17 cup generator (Blender), matcha first

## Objective
A headless Blender script that builds ONE convincing Matcha Egg Brûlée cup. It is reusable for other drinks via a material config, renders low-cost previews, and exports a web GLB.

## Context
- Read `AGENTS.md`. Product refs: `references/photography/originals/matcha-egg-brulee-poster.webp`, `references/photography/ai-prior/matcha-egg-brulee.chatgpt.png` (best view of the real cup). Print artwork: `references/branding/seal.png` (sample the black 17 / DONA'S / script / BREW HAVEN. There is no clean vector yet).
- Prior attempt for ideas only: `studio/blender/generators/starter_build.py`. Its weaknesses: the cups are too squat and wide, the brûlée reads as cinnamon dust instead of a glassy amber crust, the rim has sparkle artifacts, and the streaks are too regular.
- Blender: `.tools/blender-5.3.1-windows-x64/blender.exe`. Machine: 8 GB RAM, MX330 2 GB. Previews at low samples only.

## Files you own
`studio/blender/generators/cup.py`, `studio/blender/generators/drinks.json`, `studio/blender/output/**`. Touch nothing else.

## Requirements
1. `drinks.json`: cup geometry params (height 115 mm, top Ø 95 mm, bottom Ø 60 mm, rim roll radius, wall thickness, base ridge count/height, as defaults that are easy to edit) and per-drink material params (matcha now; eggspresso/cocoa stubs).
2. Cup = lathe profile with a rolled rim and lower ridges. Clear PET material. The liquid is a separate inner volume. The cream layer has a slightly irregular top. The brûlée crust is a thin disc with a glassy, cracked amber surface (procedural noise + bump, darker toasted spots, specular).
3. Matcha liquid: vivid green with irregular vertical white milk streaks visible through the wall (procedural texture baked to an image for export).
4. Print as a curved decal on the cup front (separate mesh slightly outside the wall, alpha-masked, black), at the size and position seen in the refs.
5. Studio scene for previews: warm ivory seamless backdrop and soft key light from the upper left, matching the ChatGPT ref. Camera ~12° above the rim.
6. CLI: `blender --background --factory-startup --python-exit-code 1 --python studio/blender/generators/cup.py -- --drink matcha --quality preview|final --export`. Preview = Eevee (or Cycles at 8 spp) at 640 px. It writes `output/matcha-preview-vN.png` (never overwrite: increment N) and, with `--export`, `output/cup-matcha.glb` with baked textures ≤ 1K, < 30k triangles.
7. Iterate: render a preview, look at it next to the refs, and fix the biggest visual gap. Do at most 4 iterations. Keep every preview.

## Acceptance
- At a glance, the preview reads as the reference cup: tapered silhouette, rim, print placement, green streaked drink, ivory cream, amber crust.
- The script runs clean from the CLI, and the GLB loads (report the gltf validator or a Blender re-import check).

## Report
Changed files, CLI commands run + timings, preview paths, remaining visual gaps (honest), GLB size/triangles.

## Result

- Added `studio/blender/generators/cup.py` and `drinks.json`. The configured 115 mm cup uses separate PET, liquid, cream, sugar and masked print meshes. Eggspresso and cocoa remain placeholders.
- Ran `.tools/blender-5.3.1-windows-x64/blender.exe --background --factory-startup --python-exit-code 1 --python studio/blender/generators/cup.py -- --drink matcha --quality preview` for v1 (11.39 s), then added `--export` for v2 (10.92 s), v3 (10.35 s) and v4 (10.43 s). All four 640 px Cycles previews used 8 samples.
- Inspected and retained `studio/blender/output/matcha-preview-v1.png`, `matcha-preview-v2.png`, `matcha-preview-v3.png` and `matcha-preview-v4.png` in the same directory. Prefer v4. Fixed clipped lettering and stray seal artwork, softened the cream boundary and adjusted streaks and lighting. No separate screenshots.
- Exported `studio/blender/output/cup-matcha.glb` (3,450,788 bytes, 24,768 triangles). Adjacent PNG bakes are `d17-ink`, `matcha-sugar`, `matcha-swirls`, `pet-droplets` and `sugar-relief`. Fresh headless Blender `--python-expr` re-import via `bpy.ops.import_scene.gltf` passed in 1.09 s with five meshes and five embedded images, maximum dimension 1024 px.
- Remaining gaps against the photo include smoother milk ribbons, less visible condensation and fine sugar cracks, and a softer contact shadow. Blender reported a denied user extension-cache write and a sampler warning for the shared print color/alpha image. Export and re-import succeeded. Browser rendering and final quality were not tested.

## Claude review (2026-12-17), v4 vs `references/photography/ai-prior/matcha-egg-brulee.chatgpt.png`
Better than the starter: the taper, rolled rim and print placement and legibility are right. Remaining gaps, by priority:
1. Proportions: the cup reads too tall and narrow. The reference is squatter, with the top Ø close to the height. Try height ~105 mm and top Ø ~98 mm.
2. Brûlée is a flat orange-brown disc. It needs glassy granular sugar, amber-to-dark toasted gradient spots and specular sparkle.
3. Cream/liquid boundary is a regular zigzag. It should be soft and irregular, with green bleeding up into the cream.
4. Streaks are uniform painted ribbons with a milky haze. They need varied width, some opaque pours and clearer green between them.
5. No contact shadow. The camera is too low; the reference is ~20–25° above the rim.
6. GLB is 3.45 MB against a 1.5 MB target. Needs gltf-transform (meshopt + KTX2/WebP) in Phase 3.
Verdict: acceptable as the 3D route's starting asset for Experiment 1. Not hero quality yet.
