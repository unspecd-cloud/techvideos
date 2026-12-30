// Cuts Apple's product photos out of their plain background -> images/<name>.png (transparent, trimmed).
// Needs the untouched downloads in images/originals/ (URLs in images/sources.txt).   Usage: node cutout.mjs [name ...]
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'images'), src = n => path.join(dir, 'originals', n + '.png');

// back:  iPad on Apple's light grey, seen straight from behind. Outline = measured edges + measured bottom corner, mirrored.
// front: the front iPad out of a transparent back/front pair. ratio = width / height from Apple's tech specs.
// pair:  already transparent, only trimmed.
const jobs = { 'a16-back': 'back', 'air11-purple-back': 'back', 'air11-starlight-back': 'back', 'air11-blue-back': 'back', 'air13-purple-back': 'back', 'pro11-back': 'back', 'pro13-back': 'back', 'mini-back': 'back',
  'air11-pair': 'pair', 'pro11-pair': 'pair', 'pro13-pair': 'pair', 'mini-pair': 'pair', 'air11-front': { from: 'air11-pair', ratio: 178.5 / 247.6 } };

const only = process.argv.slice(2);
await Promise.all(Object.entries(jobs).filter(([n]) => !only.length || only.includes(n)).map(async ([name, j]) => {
  const out = path.join(dir, name + '.png');
  if (j === 'pair') { const r = await sharp(src(name)).trim({ background: '#0000', threshold: 10 }).png().toFile(out); return console.log(name, r.width + 'x' + r.height); }
  const front = typeof j === 'object';
  let im = sharp(src(front ? j.from : name)); if (front) im = sharp(await im.trim({ background: '#0000', threshold: 10 }).png().toBuffer());
  const { data, info: { width: W, height: H } } = await im.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => (y * W + x) * 4, bg = [...data.subarray(at(20, 20), at(20, 20) + 3)];
  const fg = (x, y) => { const i = at(x, y); return front ? data[i + 3] > 200 : data[i + 3] > 200 && Math.max(...[0, 1, 2].map(c => Math.abs(data[i + c] - bg[c]))) > 9; };
  const run = (x, y, dx, dy) => { while (x >= 0 && y >= 0 && x < W && y < H && !fg(x, y)) { x += dx; y += dy; } return dx ? x : y; };
  const med = a => a.sort((p, q) => p - q)[a.length >> 1], some = (a, b) => Array.from({ length: 25 }, (_, i) => Math.round(a + (b - a) * i / 24));
  // coarse centre, then edges as medians so buttons and antenna lines do not count
  let L, R, T, B;
  if (front) { const ys = some(H * .4, H * .7); R = med(ys.map(y => run(W - 1, y, -1, 0))) + 1; T = med(some(R - H * .4, R - H * .2).map(x => run(x, 0, 0, 1))); B = med(some(R - H * .5, R - H * .2).map(x => run(x, H - 1, 0, -1))) + 1; L = Math.round(R - (B - T) * j.ratio); }
  else { const mid = Math.round(H * .6), l = run(0, mid, 1, 0); let r = l, gap = 0; while (gap < 30) { r++; gap = fg(r, mid) ? 0 : gap + 1; } r -= 30;
    const ys = some(H * .5, H * .62); L = med(ys.map(y => run(l - 60, y, 1, 0))); R = med(ys.map(y => run(r + 40, y, -1, 0))) + 1; const xs = some(L + (R - L) * .3, L + (R - L) * .7); T = med(xs.map(x => run(x, 0, 0, 1))); B = med(xs.map(x => run(x, H - 1, 0, -1))) + 1; }
  const N = Math.round((B - T) * .1), off = Array.from({ length: N }, (_, i) => Math.max(0, front ? R - 1 - run(W - 1, B - 1 - i, -1, 0) : run(L - 30, B - 1 - i, 1, 0) - L)); // corner profile, bottom row first
  for (let i = 1; i < N; i++) off[i] = Math.min(off[i], off[i - 1]);
  const I = 1.5, h = B - T, w = R - L, o = i => off[Math.min(i, h - 1 - i, N - 1)] + I, ys = Array.from({ length: h - 2 }, (_, i) => i + 1);
  const pts = [...ys.map(i => [o(i), i + .5]), ...ys.map(i => [w - o(i), i + .5]).reverse()];
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="#fff"/></svg>`)).extractChannel(3).raw().toBuffer();
  await sharp(await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: L, top: T, width: w, height: h }).removeAlpha().png().toBuffer()).joinChannel(mask, { raw: { width: w, height: h, channels: 1 } }).png().toFile(out);
  console.log(name, w + 'x' + h, 'ratio', (w / h).toFixed(4));
}));
