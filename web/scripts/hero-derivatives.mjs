// Bakes effects that were too costly to run live on phones into image files. Sources are never modified.
//   top-cut.webp    overhead crust with its soft circular cut-out (was a CSS mask)
//   plate-soft.webp the counter out of focus (was an animated CSS blur); it is soft, so 640 px is enough
//   cup-tiny.webp   under 1 KB, inlined in the page as the cup's placeholder on slow connections
import sharp from 'sharp';
const dir = 'src/assets/hero/';
const { width: w, height: h } = await sharp(dir + 'top.webp').metadata();
const r = .48 * w; // distance from the centre to the nearest side
const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
  <radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${.493 * w}" cy="${.48 * h}" r="${r}">
  <stop offset=".73"/><stop offset=".76" stop-opacity="0"/></radialGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/></svg>`);
await sharp(dir + 'top.webp').ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).webp({ quality: 90 }).toFile(dir + 'top-cut.webp');
await sharp(dir + 'plate.webp').resize(640).blur(640 * .004).webp({ quality: 80 }).toFile(dir + 'plate-soft.webp');
await sharp(dir + 'cup.webp').resize(40).webp({ quality: 50, alphaQuality: 50 }).toFile(dir + 'cup-tiny.webp');
