// Cuts official product photos out of their plain background -> images/<model>.png (transparent, trimmed).
// Usage: node cutout.mjs [name ...]
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'images');

// box = search area around ONE phone, in source pixels. mode:
//  silhouette: phone stands alone on a plain background, outline is traced row by row
//  corner:     straight-on phone partly touched by other things (hands); the clean top-left
//              corner is traced and mirrored to all four corners of `rect`
const jobs = {
  'galaxy-s26-ultra':  { src: 'galaxy-s26-ultra.jpg', mode: 'silhouette', box: [1500, 100, 1500, 2850] },
  'galaxy-s26-plus':   { src: 'galaxy-s26-plus.jpg',  mode: 'silhouette', box: [1520, 130, 1470, 2750] },
  'iphone-18-pro-max': { src: 'iphone-18-pro-and-pro-max.png', mode: 'corner', find: [1400, 400, 1150, 500], cleanBottom: "right" },
  'iphone-18-pro':     { src: 'iphone-18-pro-and-pro-max.png', mode: 'corner', find: [2700, 550, 1050, 500], cleanBottom: "left" },
};

//  alpha:      transparent source with a baked floor shadow: solid pixels only, clean top corners
//              mirrored to the bottom so the shadow is gone
for (const n of ["pixel-11-pro", "pixel-11", "pixel-10", "pixel-10a"]) jobs[n] = { src: n + ".png", mode: "alpha" };

//  pair:  straight front view standing in front of the back view; the clean top-right corner is mirrored
jobs["iphone-16"]  = { src: "iphone-16.png",  mode: "pair", ratio: 71.6 / 147.6 };
jobs["iphone-17e"] = { src: "iphone-17e.png", mode: "pair", ratio: 71.5 / 146.7 };
//  trace: slightly angled front view; left edge traced by hand (pixels in the trimmed source), rest from alpha
jobs["iphone-17"]  = { src: "iphone-17.png",  mode: "trace", left: [[525.4,-1.5],[525.4,91.9],[520,110.2],[515.2,137.7],[511.4,176.5],[509.5,219.7],[509.5,2063.3],[511.4,2095.7],[515.2,2125.3],[521.6,2156.1],[531.3,2186.3],[544.8,2214.3],[561,2239.7],[579.9,2263.4],[604.2,2284.4],[633.8,2298.5],[660.8,2306]] };
jobs["iphone-air"] = { src: "iphone-air.png", mode: "trace", left: [[575.1,-1.5],[575.1,125.3],[571.9,149.6],[569.7,181.9],[568.7,219.7],[568.7,2174.3],[570.3,2204],[574,2236.3],[581.1,2268.7],[592.4,2302.1],[609.1,2333.4],[630.1,2360.4],[655.5,2384.7],[682.5,2399.8],[707.8,2407.3]] };

// BACK VIEWS
jobs["galaxy-s26-ultra-back"] = { src: "galaxy-s26-ultra-back.jpg", mode: "silhouette", box: [1560, 120, 1380, 2780] };
jobs["galaxy-s26-plus-back"]  = { src: "galaxy-s26-plus-back.jpg",  mode: "silhouette", box: [1580, 160, 1340, 2700] };
//  backpair: back view standing in front of the front view; clean left corners are mirrored, right = its right edge in the trimmed source
jobs["iphone-18-pro-max-back"] = { src: "iphone-18-pro-max-back.png", mode: "backpair", right: 1205 };

jobs["iphone-18-pro-back"] = { src: "iphone-18-pro-back.png", mode: "backpair", right: 1103 };
jobs["iphone-air-back"] = { src: "iphone-air-back.png", mode: "silhouette", box: [1990, 600, 850, 1660] };
jobs["iphone-17-back"]  = { src: "iphone-17-back.png",  mode: "silhouette", box: [1985, 605, 850, 1660] };
jobs["iphone-17e-back"] = { src: "iphone-17e-back.png", mode: "silhouette", box: [2000, 622, 850, 1640], T: 14 };
for (const n of ["pixel-11-pro-back", "pixel-11-back", "pixel-10-back", "pixel-10a-back"]) jobs[n] = { src: n + ".png", mode: "alpha" };
jobs["pixel-10-frost"] = { src: "pixel-10-frost.png", mode: "alpha" };
// iphone-16-back is made by cutout-iphone-16.mjs

const only = process.argv.slice(2);
await Promise.all(Object.entries(jobs).filter(([n]) => !only.length || only.includes(n)).map(async ([name, j]) => {
  if (j.mode === "backpair") return backpairCut(name, j);
  if (j.mode === "pair") return pairCut(name, j);
  if (j.mode === "trace") return traceCut(name, j);
  if (j.mode === "alpha") return alphaCut(name, j);
  const { data, info } = await sharp(path.join(dir, 'originals', j.src)).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels;
  const [bx, by, bw, bh] = j.box ?? j.find;
  const bgAt = (by + 4) * W * C + (bx + 4) * C, bg = [data[bgAt], data[bgAt + 1], data[bgAt + 2]];
  const diff = (x, y) => { const i = (y * W + x) * C; return Math.max(...[0, 1, 2].map(c => Math.abs(data[i + c] - bg[c]))); };
  const T = j.T ?? 40;
  const edge = (y, from, to) => { // sub-pixel x of first/last non-background pixel
    const s = Math.sign(to - from);
    for (let x = from; x !== to; x += s) { const d = diff(x, y); if (d > T) { const p = diff(x - s, y); return x + 0.5 - s * 0.5 * (1 - Math.min(1, Math.max(0, (T - p) / (d - p || 1)))); } }
    return null;
  };
  let pts;
  if (j.mode === 'silhouette') {
    const L = [], R = [];
    for (let y = by; y < by + bh; y++) { const l = edge(y, bx, bx + bw), r = edge(y, bx + bw, bx); if (l !== null && r - l > 60) { L.push([l + 1.2, y + .5]); R.push([r - 1.2, y + .5]); } }
    pts = [...L, ...R.reverse()];
  } else {
    // top-left corner profile
    const prof = []; let top = null;
    for (let y = by; y < by + bh; y++) { const l = edge(y, bx, bx + bw); if (l !== null && l < bx + bw - 60) { top ??= y; prof.push(l); } }
    const left = Math.min(...prof.slice(200, 330)), off = prof.slice(0, 330).map(x => Math.max(0, x - left));
    // right edge just below the top, bottom edge from the clean right-hand corner
    const yR = top + 330; const right = edge(yR, bx + bw - 1, left | 0);
    const xb = Math.round(j.cleanBottom === "left" ? left + 220 : right - 220); let y = H - 5; while (diff(xb, y) <= T) y--; const bottom = y + 1;
    // fingertips overlap the metal frame at the sides: rebuild that thin strip from clean rows above/below
    const l0 = Math.floor(left), r0 = Math.ceil(right), ya = top + 335, yb = bottom - 335, S = 22;
    for (let yy = ya; yy <= yb; yy++) { const t = (yy - ya) / (yb - ya);
      for (const x of [...Array(S).keys()].flatMap(k => [l0 + k, r0 - k])) for (let c = 0; c < 3; c++)
        data[(yy * W + x) * C + c] = data[(ya * W + x) * C + c] * (1 - t) + data[(yb * W + x) * C + c] * t; }
    const I = 1.5, n = off.length; console.log(name, { left, top, right, bottom });
    const tl = off.map((o, i) => [left + o + I, top + i + I]);
    pts = [...tl, ...[...tl].reverse().map(([a, b]) => [a, bottom - (b - top)]), ...tl.map(([a, b]) => [right - (a - left), bottom - (b - top)]), ...[...tl].reverse().map(([a, b]) => [right - (a - left), b])];
  }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - x0, h = Math.ceil(Math.max(...ys)) - y0;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polygon points="${pts.map(([a, b]) => (a - x0).toFixed(2) + ',' + (b - y0).toFixed(2)).join(' ')}" fill="#fff"/></svg>`;
  const mask = await sharp(Buffer.from(svg)).extractChannel(3).raw().toBuffer();
  await sharp(data, { raw: { width: W, height: H, channels: C } }).extract({ left: x0, top: y0, width: w, height: h }).joinChannel(mask, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(dir, name + '.png'));
  console.log(name, w + 'x' + h);
}));

async function alphaCut(name, j) {
  const { data, info: { width: W, height: H } } = await sharp(path.join(dir, "originals", j.src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const A = (x, y) => data[(y * W + x) * 4 + 3], rows = [];
  for (let y = 0; y < H; y++) { let l = 0, r = W - 1; while (l < W && A(l, y) < 250) l++; while (r > l && A(r, y) < 250) r--; rows.push(r - l > 40 ? [l, r + 1] : null); }
  const top = rows.findIndex(Boolean); let bottom = H - 1; while (!rows[bottom] || rows[bottom][1] - rows[bottom][0] < 200) bottom--; bottom++;
  const h = bottom - top, N = Math.min(130, Math.round(h * .12)), out = [];
  for (let i = 0; i < h; i++) out.push(i < h - N ? rows[top + i] : rows[top + (h - 1 - i)]);
  const x0 = Math.min(...out.map(r => r[0])), w = Math.max(...out.map(r => r[1])) - x0;
  const pts = [...out.map((r, i) => [r[0] - x0 + .7, i + .5]), ...out.map((r, i) => [r[1] - x0 - .7, i + .5]).reverse()];
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polygon points="${pts.map(p => p.join(",")).join(" ")}" fill="#fff"/></svg>`)).extractChannel(3).raw().toBuffer();
  await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top, width: w, height: h }).flatten({ background: "#111" }).joinChannel(mask, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(dir, name + ".png"));
  console.log(name, w + "x" + h);
}

function poly(pts, w, h) { return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polygon points="${pts.map(p => p.join(",")).join(" ")}" fill="#fff"/></svg>`)).extractChannel(3).raw().toBuffer(); }
async function pairCut(name, j) {
  const { data, info: { width: W, height: H } } = await sharp(path.join(dir, "originals", j.src)).trim({ threshold: 5 }).flatten({ background: "#fff" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bg = [0, 1, 2].map(c => data[(2 * W + W - 3) * 3 + c]), fg = (x, y) => Math.max(...[0, 1, 2].map(c => Math.abs(data[(y * W + x) * 3 + c] - bg[c]))) > 60;
  const R = []; for (let y = 0; y < H; y++) { let x = W - 1; while (x > 0 && !fg(x, y)) x--; R.push(x + 1); }
  const top = R.findIndex(r => r > W * .6), N = Math.round(H * .13), right = Math.max(...R.slice(top + N - 20, top + N + 20));
  let bottom = H - 1; const xm = Math.round(right - H * .2); while (!fg(xm, bottom)) bottom--; bottom -= Math.round(H * .0025); // drop the light contact line
  const h = bottom - top, w = Math.round(h * j.ratio), x0 = right - w, off = R.slice(top, top + N).map(r => Math.max(0, right - r) + 1.2);
  const o = i => off[Math.min(i, h - 1 - i, N - 1)], ys = [...Array(h).keys()];
  const mask = await poly([...ys.map(i => [o(i), i + .5]), ...ys.map(i => [w - o(i), i + .5]).reverse()], w, h);
  await sharp(data, { raw: { width: W, height: H, channels: 3 } }).extract({ left: x0, top, width: w, height: h }).joinChannel(mask, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(dir, name + ".png"));
  console.log(name, w + "x" + h);
}
async function traceCut(name, j) {
  const { data, info: { width: W, height: H } } = await sharp(path.join(dir, "originals", j.src)).trim({ threshold: 5 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mask = await poly([...j.left.map(([x, y]) => [x + 1, y]), [j.left.at(-1)[0], H], [W, H], [W, 0]], W, H);
  for (let i = 0; i < W * H; i++) data[i * 4 + 3] = Math.max(0, Math.min(255, (data[i * 4 + 3] - 215) * 6.4)) * mask[i] / 255;
  const r = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  const i = await sharp(r).trim({ background: "#0000", threshold: 10 }).png().toFile(path.join(dir, name + ".png"));
  console.log(name, i.width + "x" + i.height);
}

async function backpairCut(name, j) {
  const { data, info: { width: W, height: H } } = await sharp(path.join(dir, "originals", j.src)).trim({ threshold: 5 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const A = (x, y) => data[(y * W + x) * 4 + 3], L = [];
  for (let y = 0; y < H; y++) { let x = 0; while (x < W && A(x, y) < 250) x++; L.push(x); }
  const top = L.findIndex(x => x < j.right * .5), xm = Math.round(j.right * .4); let bottom = H - 1; while (A(xm, bottom) < 250) bottom--; bottom++;
  const N = 330, left = [...L.slice(top + N, top + N + 60)].sort((a, b) => a - b)[30], h = bottom - top, w = j.right - left;
  const o = i => Math.max(0, L[top + Math.min(i, h - 1 - i, N)] - left) + 1.2, ys = [...Array(h).keys()];
  const mask = await poly([...ys.map(i => [o(i), i + .5]), ...ys.map(i => [w - o(i), i + .5]).reverse()], w, h);
  await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left, top, width: w, height: h }).flatten({ background: "#111" }).joinChannel(mask, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(dir, name + ".png"));
  console.log(name, w + "x" + h);
}
