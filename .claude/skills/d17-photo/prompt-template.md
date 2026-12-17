Use the $imagegen skill with the built-in image_gen tool (do NOT use the CLI fallback or any API key).

Create ONE photorealistic commercial product photograph.

IMAGE 1 = PRODUCT REFERENCE for "{{PRODUCT_NAME}}" from De Seventeen Brew Haven (D17). It is the only source of product identity. Preserve exactly:
- Cup: short, tapered clear plastic cup, rolled rim, slightly ridged base (unless the reference shows different packaging; then follow the reference).
- Print: black "17" mark with the small "DONA'S" cup-lid tag on the 7, the handwritten "de seventeen" script, and "BREW HAVEN". Same size and position on the cup.
- {{IDENTITY}}   <- only what is visible in THIS reference: liquid colors, layers, streaks, topping, ice
- Real proportions and serving size. Do not invent ingredients, garnish, straws, lids, ice, props or decorations.
Remove: all poster text, caption boxes, logos printed on the background, coasters, counters, backgrounds.

{{STYLE_CLAUSE}}   <- if IMAGE 2 is attached: "IMAGE 2 is a QUALITY REFERENCE ONLY: match its clarity, sharpness and photorealism. Do not copy its drink, colors, lighting or background; those come from the variant block below."

{{VARIANT}}

Commercial food photography: crisp focus on print and topping. No HDR look, no overprocessing, no text, no watermark.

After generating, copy the image to {{OUTPUT_PATH}} (create folders). Modify no other file. Reply only with the saved path and one sentence on any deviation from the reference.

--- VARIANT BLOCKS ---
studio-ivory: Warm ivory seamless background (#F3EBDF range). Square 1:1. Camera about 12° above the rim, frontal, centered. The cup fills 55–60% of frame height, with clear space above the rim and below the base. Soft key light from the upper left, gentle fill, soft natural contact shadow. Light condensation only.
cutout: Same camera and light as studio-ivory, but the background must be fully transparent (PNG alpha). No shadow, clean edges, rim highlights kept.
dark: Near-black stone counter, warm directional side light from the left, deep brown shadows, subtle reflection under the cup, dark wooden slats softly blurred in the background. 4:5 portrait. The cup fills about 50% of frame height.
wide: 16:9 editorial. The cup sits at the right third on a warm ivory or dark counter (as specified), with generous empty space on the left for a headline.
macro: Close macro of the caramelized brûlée surface and rim, shallow depth of field. Only textures visible in the reference.
