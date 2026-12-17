"""Make responsive web variants (AVIF + WebP) from an approved master.

usage: python scripts/photo_variants.py studio/photography/approved/<id>.<variant>.vN.png [--widths 480,800,1200]
Writes to studio/photography/web/<stem>-<w>.{avif,webp}. Never touches the master.
"""
import argparse, json
from pathlib import Path
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("master")
ap.add_argument("--widths", default="480,800,1200")
a = ap.parse_args()

src = Path(a.master)
if "approved" not in src.parts:
    raise SystemExit("Only approved masters are converted (studio/photography/approved/).")
out = Path("studio/photography/web"); out.mkdir(parents=True, exist_ok=True)
im = Image.open(src)
alpha = im.mode in ("RGBA", "LA")
im = im.convert("RGBA" if alpha else "RGB")
made = []
for w in sorted({int(x) for x in a.widths.split(",")}):
    if w > im.width:
        continue
    r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    for fmt, kw in (("avif", {"quality": 55}), ("webp", {"quality": 80, "method": 6})):
        p = out / f"{src.stem}-{w}.{fmt}"
        r.save(p, fmt.upper(), **kw)
        made.append({"file": p.as_posix(), "w": w, "bytes": p.stat().st_size})
print(json.dumps(made, indent=1))
