// iPhone 16 back in high resolution. Apple has no full, uncovered back photo, so it is composed from two
// official photos: top part from the camera close-up, rest from the front+back photo; the plain strip hidden
// behind the front phone (lower right) is the mirrored left strip of the same photo.
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'images');
const load = async f => { const { data, info } = await sharp(path.join(dir, 'originals', f)).trim({ threshold: 5 }).flatten({ background: '#f5f5f7' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, W: info.width, H: info.height }; };
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const A = await load('iphone-16-back.png'), B0 = await load('iphone-16-back-top.png');
const edges = im => { const fg = (x, y) => { const i = (y * im.W + x) * 3; return Math.max(...[245, 245, 247].map((b, c) => Math.abs(im.d[i + c] - b))) > 45; }; return { L: y => { let x = 0; while (x < im.W && !fg(x, y)) x++; return x; }, R: y => { let x = im.W - 1; while (x > 0 && !fg(x, y)) x--; return x + 1; }, T: x => { let y = 0; while (y < im.H && !fg(x, y)) y++; return y; }, D: x => { let y = im.H - 1; while (y > 0 && !fg(x, y)) y--; return y + 1; } }; };
const ea = edges(A), eb = edges(B0), rows = (e, H, a, b) => Array.from({ length: 60 }, (_, i) => e(Math.round(H * (a + (b - a) * i / 60))));
const la = med(rows(ea.L, A.H, .5, .8)), ta = ea.T(700), h = ea.D(700) - ta - 6, w = Math.round(h * 71.6 / 147.6);
const lb = med(rows(eb.L, B0.H, .42, .55)), rb = med(rows(eb.R, B0.H, .35, .44)), tb = eb.T(Math.round((lb + rb) / 2)), k = w / (rb - lb);
const bw = Math.round(B0.W * k), bh = Math.round(B0.H * k), B = await sharp(B0.d, { raw: { width: B0.W, height: B0.H, channels: 3 } }).resize(bw, bh, { fit: 'fill' }).raw().toBuffer();
const px = (x, y, c) => A.d[((y + ta) * A.W + x + la) * 3 + c], bx = (x, y, c) => B[(Math.min(bh - 1, y + Math.round(tb * k)) * bw + Math.min(bw - 1, x + Math.round(lb * k))) * 3 + c];
const seam = Math.round(w * .655), cut = Math.round(Math.min(bh - tb * k - 30, h * .335)), F = 40, out = Buffer.alloc(w * h * 3);
const off = Array.from({ length: h }, (_, y) => [0, 1, 2].map(c => { let s = 0, n = 0; for (let yy = Math.max(0, y - 25); yy <= Math.min(h - 1, y + 25); yy++) for (let i = 1; i < 14; i++) { s += px(seam - i, yy, c) - px(w - 1 - seam + i, yy, c); n++; } return s / n; }));
const raw = (x, y, c) => x <= seam ? px(x, y, c) : px(w - 1 - x, y, c) + off[y][c] * Math.max(0, 1 - (x - seam) / (w * .3));
// the front phone casts a soft shadow next to the seam: flatten it to a straight tone ramp between two clean columns
const x1 = Math.round(w * .5), x2 = Math.round(w * .9), STEP = 40, bands = new Map();
const band = q => { if (!bands.has(q)) { let y = Math.max(q * STEP, h * .345); if (y > h * .38 && y < h * .5) y = h * .37; else if (y >= h * .5 && y < h * .61) y = h * .62; y = Math.round(Math.min(h - 70, y));
  const p = [0, 1, 2].map(c => { const m = []; for (let x = x1 - 20; x <= x2 + 20; x++) { let t = 0, n = 0; for (let yy = y - 45; yy <= y + 45; yy += 2) for (let dx = -4; dx <= 4; dx += 2) { t += raw(x + dx, yy, c); n++; } m.push(t / n); }
    const at = i => { let t = 0; for (let k = i - 10; k <= i + 10; k++) t += m[Math.max(0, Math.min(m.length - 1, k))]; return t / 21; }, a = at(20), b = at(20 + x2 - x1);
    return Array.from({ length: x2 - x1 + 1 }, (_, i) => a + (b - a) * i / (x2 - x1) - m[i + 20]); }); bands.set(q, p); } return bands.get(q); };
const low = (x, y, c) => { const v = raw(x, y, c); if (x < x1 || x > x2) return v; const q = y / STEP, f = Math.floor(q), t = q - f, e = Math.min(1, (x - x1) / 60, (x2 - x) / 60); return v + e * (band(f)[c][x - x1] * (1 - t) + band(f + 1)[c][x - x1] * t); };
const gain = Array.from({ length: w }, (_, x) => [0, 1, 2].map(c => { let s = 0, n = 0; for (let i = -14; i < 14; i++) for (let dx = -12; dx <= 12; dx++) { const X = Math.max(8, Math.min(w - 9, x + dx)); s += low(X, cut + i, c) - bx(X, cut + i, c); n++; } return s / n; }));
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
  let v; if (y >= cut) v = low(x, y, c); else { v = bx(x, y, c) + gain[x][c]; const t = (cut - y) / F; if (t < 1) v = v * t + low(x, y, c) * (1 - t); }
  out[(y * w + x) * 3 + c] = Math.max(0, Math.min(255, v));
}
const N = 330, o = i => { const j = Math.min(i, h - 1 - i); return j > N ? 1.5 : Math.max(0, ea.L(ta + j) - la) + 1.5; }, ys = [...Array(h).keys()];
const pts = [...ys.map(i => [o(i), i + .5]), ...ys.map(i => [w - o(i), i + .5]).reverse()];
const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="#fff"/></svg>`)).extractChannel(3).raw().toBuffer();
await sharp(out, { raw: { width: w, height: h, channels: 3 } }).joinChannel(mask, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(dir, 'iphone-16-back.png'));
console.log('iphone-16-back', w + 'x' + h);
