---
name: d17-photo
description: Generate or revise a D17 product photograph through Codex's built-in image_gen (ChatGPT subscription, no API key), then review and register it. Use for "/d17-photo <product-id> [variant] [notes]", e.g. /d17-photo matcha-egg-brulee, /d17-photo cocoa-egg-brulee dark, /d17-photo spanish-latte revise "less peach background".
---

# /d17-photo <product-id> [variant=studio-ivory] [revise "<notes>"]

Variants: `studio-ivory` (menu, square), `cutout` (transparent PNG), `dark` (cinematic, Egg Brûlée poster mood), `wide` (16:9 editorial), `macro` (detail). Default `studio-ivory`. Do not batch every variant; generate what a page actually uses.

## Steps
1. **Resolve product.** Look up `<product-id>` in `studio/photography/registry.json`. If it is missing, find it in `data/menu.draft.json` (match the id, or a name plus category). If the name is ambiguous, e.g. two Spanish Lattes, ask the user which one. Product reference: `references/photography/originals/<file>`. If there is none, stop and list the exact photo needed: front-on, whole cup visible, plus the folder to drop it in.
2. **Build prompt** from `prompt-template.md`: fill PRODUCT + IDENTITY (describe only what is visible in *this* product's reference) + the VARIANT block. If an approved style master exists (`registry.json → styleMaster`), attach it as the 2nd image with the style-only clause. Save the prompt to `studio/photography/prompts/<id>.<variant>.v<N>.md` (next free N; never overwrite).
3. **Generate** (prompt via stdin; `-i` swallows positional args):
   ```
   codex exec -s workspace-write -C . -i <product-ref> [-i <style-master>] - < studio/photography/prompts/<id>.<variant>.v<N>.md > studio/photography/prompts/<id>.<variant>.v<N>.log 2>&1
   ```
   Run with the Bash tool's run_in_background (never shell `&`: the job outlives the call and `ps` cannot see codex.exe; check with `tasklist | grep -i codex`). ~1–3 min, ~20k Codex tokens per image. One generation at a time.
4. **Review** (Read the output image and the reference side by side). Reject if any: wrong cup shape, wrong or garbled print, ingredients/colors not in reference, extra garnish/props, text artifacts, framing off-template, background not warm ivory. Record verdict + specific notes.
5. **Register** in `registry.json → products[id].candidates[]`: `{file, prompt, refs, date, verdict: "rejected|shortlisted", notes}`. Max 2 auto-revisions, then show the user the best candidate.
6. **Approval is the user's.** On approval: copy (never move) to `studio/photography/approved/<id>.<variant>.v<N>.png`, set `approvedMaster`, then run `python scripts/photo_variants.py <approved file>` for web sizes. `ownerVerified` stays false until the café owner confirms it represents the real product.

## Fallback (if Codex image_gen fails)
Write the prompt file anyway, then tell the user exactly: the files to attach in ChatGPT (absolute paths, in order), the prompt file to paste, and where to save the result (`studio/photography/candidates/<id>/<id>.<variant>.vN.png`). Then continue from step 4.
