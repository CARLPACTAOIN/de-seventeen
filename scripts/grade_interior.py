"""Grade the owner's interior photos for web use. Honest corrections only: no content changes.

Usage:  python -I scripts/grade_interior.py            (from the repo root)
Reads   references/interior/<name>.JPG   (read-only originals)
Writes  studio/photography/interior/<name>.graded.v1.jpg   (2400 px long side; never overwrites: bump the version)

Per image: optional crop (fractions of width/height) -> partial grey-world white balance
(night shots keep most of their tungsten warmth) -> percentile levels (exposure) -> gentle
shadow lift / highlight roll-off -> light denoise via area downscale -> mild unsharp mask.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'references/interior', ROOT / 'studio/photography/interior'
VERSION = 'v2'  # v1: wb pulled the night shots grey and left flash shots flat
LONG = 2400

# wb: 0 = keep camera colour, 1 = full grey-world neutral. contrast: S-curve strength. warm: push toward amber (+) / cool (-).
# vignette: edge darkening (softens flash fall-off). crop: (left, top, right, bottom) fractions.
PICKS = {
    'IMG_4829': dict(wb=.08, contrast=.35, warm=.03, vignette=.22),               # dining corner: spiral lamp, fairy lights, lit sign
    'IMG_4836': dict(wb=.08, contrast=.35, warm=.03, vignette=.22),               # same corner, tighter
    'IMG_4855': dict(wb=.10, contrast=.30, warm=.02, vignette=.18),               # lit sign close-up
    'IMG_4845': dict(wb=.45, contrast=.40, warm=.02, vignette=.25),               # espresso machine (flash): neutralise, add depth
    'IMG_5449': dict(wb=.10, contrast=.25, warm=.04, vignette=.15, crop=(0, 0, 1, .80)),  # wide room; crop removes the date stamp
}


def grade(name: str, wb: float, contrast: float, warm: float, vignette: float, crop=None) -> Path:
    out = OUT / f'{name}.graded.{VERSION}.jpg'
    if out.exists():
        sys.exit(f'{out} exists: bump VERSION instead of overwriting')
    im = ImageOps.exif_transpose(Image.open(SRC / f'{name}.JPG')).convert('RGB')
    if crop:
        w, h = im.size
        im = im.crop((round(crop[0] * w), round(crop[1] * h), round(crop[2] * w), round(crop[3] * h)))
    im.thumbnail((LONG, LONG), Image.Resampling.BOX)  # area average = mild denoise
    a = np.asarray(im).astype(np.float32) / 255
    # partial grey-world white balance on mid-tones only
    lum = a.mean(axis=2)
    mid = (lum > .15) & (lum < .85)
    means = a[mid].mean(axis=0)
    gains = 1 + wb * (means.mean() / means - 1)
    a = np.clip(a * gains, 0, 1)
    # exposure: map the 0.5th..99.7th luminance percentiles to 0.02..0.97
    lum = a.mean(axis=2)
    lo, hi = np.percentile(lum, [.5, 99.7])
    a = np.clip((a - lo) / max(hi - lo, 1e-3), 0, 1) * .95 + .02
    # S-curve on luminance (contrast without hue shifts): deeper blacks, flash flatness reduced
    lum = a.mean(axis=2, keepdims=True)
    s_curve = lum + contrast * (lum - .5) * (1 - np.abs(2 * lum - 1)) * 2 * lum * (1 - lum) * 4
    a = a * (np.clip(s_curve, 0, 1) / np.maximum(lum, 1e-3))
    # warmth: tiny red up / blue down, scaled by luminance so blacks stay neutral
    a[..., 0] *= 1 + warm; a[..., 2] *= 1 - warm
    # vignette
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) / np.sqrt(2)
    a *= (1 - vignette * np.clip((r - .45) / .55, 0, 1) ** 2)[..., None]
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=3))
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(out, quality=90, optimize=True, progressive=True)
    return out


if __name__ == '__main__':
    for n, p in PICKS.items():
        print(grade(n, **p).relative_to(ROOT))
