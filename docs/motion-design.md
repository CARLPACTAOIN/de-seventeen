# Motion language (v0, tuned during Experiments 1–2)

Principle: motion explains space and hierarchy. There is one signature move per screen and nothing decorative-only. Everything works with motion off.

## Tokens
| Token | Value | Use |
|---|---|---|
| `ease.out` | `cubic-bezier(.16,1,.3,1)` (expo-out) | entrances, reveals |
| `ease.inOut` | `cubic-bezier(.65,0,.35,1)` | camera, section hinges |
| `ease.torch` | power3.in spark (22%) → power2.out spread; 1.1 s per element, 140 ms stagger | the signature heat reveal (expo.out tested in E3: read as a pop, ~150 ms of visible travel) |
| `dur.micro` | 160 ms | hover, press |
| `dur.ui` | 320 ms | menus, filters |
| `dur.reveal` | 700–900 ms | text/image reveals |
| `stagger.line` | 60 ms | line-by-line type |
| Scene (hero ↔ series) | one gesture plays the whole scene: 3.1 s forward, 2.3 s back, with a pause on the overhead crust, ×.85 in portrait; quick response, slower through the crust/seal, soft arrival. Values in `web/src/scripts/scenes.ts` | pinned scenes only |

## Rules
- Entrances wait for the readiness gate: fonts loaded + poster decoded + layout measured. Never "only after refresh".
- Reveals use `clip-path`/mask on a wrapper that already reserves its final size. Zero CLS. Text is never above its mask before reveal.
- Every pinned scene starts and ends on a complete composition, and the page never rests between two. Content you read (series downwards, /menu) always scrolls natively, with no snapping.
- Scroll timelines are reversible and idempotent. Loading mid-page initializes at the current progress with no replay.
- Hover is decorative only on `(hover:hover)`. Touch gets press states instead.
- `prefers-reduced-motion`: no scrubbed camera (static stops via buttons), fades ≤ 200 ms, no parallax.
- Max wait before content is readable: 0 ms. No intro gate. A loading sequence may overlay only what is still loading.
