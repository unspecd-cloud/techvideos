// Renders still PNGs (1080x1920) from data/same-price-02.json.
// All slides: node render.mjs      Some: node render.mjs 1 2
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = here;
const D = JSON.parse(fs.readFileSync(path.join(root, 'data/same-price-02.json'), 'utf8'));
const T = D.text;
const LIME = '#C6FF00', RED = '#FF3B30', PAPER = '#F4F2EC', BG = '#0B0B0B', INK = '#141412';
const CX = 540;                  // grid: content x 140..940, y 320..1600
const b64 = f => fs.readFileSync(f).toString('base64');
const font = (fam, w, f) => `@font-face{font-family:${fam};font-weight:${w};src:url(data:font/woff2;base64,${b64(path.join(root, 'node_modules/@fontsource', f))}) format('woff2')}`;
const img = n => { const f = path.join(here, 'images', n); if (!fs.existsSync(f)) throw new Error('Missing image: ' + n); return IMG[n]; };
const IMG = {}; // pre-scaled to 2x display size for a clean downsample
await Promise.all([...new Set([...D.pairs.flatMap(p => [p.iphone.image, p.android.image]), ...[...T.cover.phones, ...T.ending.phones].flatMap(p => p.pair ? [p.pair] : [p.front, p.back])])].map(async n => { const f = path.join(here, 'images', n); if (fs.existsSync(f)) IMG[n] = 'data:image/png;base64,' + (await sharp(f).resize({ height: 1500, withoutEnlargement: true }).png().toBuffer()).toString('base64'); }));
const esc = s => String(s).replace(/'/g, '’').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rng = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
const usd = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2 }), eur = n => '€' + n.toLocaleString('en-US', { minimumFractionDigits: 2 });

const css = `${font('Anton', 400, 'anton/files/anton-latin-400-normal.woff2')}
${[400, 500, 600, 700].map(w => font('Plex', w, `ibm-plex-mono/files/ibm-plex-mono-latin-${w}-normal.woff2`)).join('\n')}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1920px;background:${BG};position:relative;overflow:hidden;color:#fff;font-family:Plex}
.abs{position:absolute}.anton{font-family:Anton;font-weight:400;line-height:1}
svg{position:absolute;left:0;top:0;overflow:visible}
.paper{position:absolute;color:${INK};filter:drop-shadow(0 10px 18px rgba(0,0,0,.55))}
.paper .sheet{position:absolute;inset:0;background:${PAPER}}
.tex{position:absolute;inset:0;mix-blend-mode:multiply;opacity:.22}
.paper .tex{position:absolute;inset:0;mix-blend-mode:multiply;opacity:.22}
.paper .in{position:absolute;left:26px;right:26px}
.dash{height:0;border-top:3px dashed ${INK};opacity:.75}
.row{display:flex;align-items:baseline;white-space:nowrap;font-weight:500}
.lead{flex:1;display:flex;justify-content:flex-end;margin:0 8px;opacity:.55;text-align:left}
.val{position:relative;font-weight:700}.val b{position:relative;font-weight:700}
.val.part{font-weight:400;display:inline-block;padding:7px 14px 9px}.val svg{left:-9px;top:-1px;width:calc(100% + 18px);height:calc(100% + 2px)}`;

// background grain + paper texture
const defs = `<svg width="1080" height="1920"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.38"/></filter><rect width="1080" height="1920" filter="url(#g)" opacity=".13"/></svg>`;
const tex = seed => `<svg class="tex" width="100%" height="100%"><filter id="p${seed}"><feTurbulence type="fractalNoise" baseFrequency=".035 .5" numOctaves="3" seed="${seed}"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .43  0 0 0 0 .38  .5 0 0 0 -.17"/></filter><rect width="100%" height="100%" filter="url(#p${seed})"/></svg>`;

const marker = key => { // highlighter stroke: uneven ends and edges
  const r = rng(key), n = 9, top = [], bot = [];
  for (let i = 0; i <= n; i++) { const x = i / n * 100; top.push([x, 9 + r() * 7]); bot.push([x, 88 + r() * 8]); }
  top[0][0] = 1 + r() * 2; bot[0][0] = -1 + r() * 2; top[n][0] = 99 + r() * 2; bot[n][0] = 97 + r() * 2;
  const p = [...top, ...bot.reverse()].map(a => a.map(v => v.toFixed(1)).join(',')).join(' ');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${p}" fill="${LIME}"/><polygon points="2,${60 + r() * 8} 98,${54 + r() * 8} 97,${84 + r() * 5} 1,${86 + r() * 5}" fill="#A9DB00" opacity=".35"/></svg>`;
};
const zigzag = (w, h, key, topL = 0, topR = 0) => { const r = rng(key), n = Math.round(w / 15), pts = [`0 ${topL}px`, `${w}px ${topR}px`]; for (let i = 0; i <= n * 2; i++) pts.push(`${(w - i * w / (n * 2)).toFixed(1)}px ${(h - (i % 2 ? 0 : 10 + r() * 3)).toFixed(1)}px`); return `polygon(${pts.join(',')})`; };

const paper = (x, y, w, h, key, body, seed, slope = 0) => `<div class="paper" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="sheet" style="clip-path:${zigzag(w, h, key, 0, slope)}">${tex(seed)}${body}</div></div>`;

// Two phones side by side, same height, standing on the same line (bottom = y)
const phones = (y, H, left, right, off = 203) => `<svg width="1080" height="1920">${[[-1, left], [1, right]].map(([d, n]) => `<image href="${img(n)}" x="${CX + d * off - 200}" y="${y - H}" width="400" height="${H}" preserveAspectRatio="xMidYMax meet"/>`).join('')}</svg>`;

const icon = (ok, x, y, s) => `<svg width="1080" height="1920"><path d="${ok ? `M${x} ${y + s * .55}l${s * .36} ${s * .36}L${x + s} ${y + s * .1}` : `M${x} ${y}l${s} ${s}M${x + s} ${y}l${-s} ${s}`}" stroke="${ok ? LIME : RED}" stroke-width="13" fill="none"/></svg>`;

// Receipt: name, three big specs, price. Specs marked "hide" in the JSON stay off the slide.
const receiptW = 390;
const receipt = (p, side) => { const ph = p[side], and = side === "iphone", eu = p.iphone.eu_name || p.android.eu_name;
  const rows = p.specs.filter(s => !s.hide).map(s => `<div style="height:90px;white-space:nowrap"><div style="font-size:25px;line-height:28px;font-weight:500">${esc(s.label)}</div><div style="font-size:56px;line-height:60px;letter-spacing:-1.5px;padding-left:${and ? 6 : 0}px"><span class="val">${and ? marker(side + p.pair + s.label) : ""}<b>${esc(s[side])}</b></span></div></div>`).join("");
  return `<div class="in" style="top:16px"><div style="font-size:31px;font-weight:700;height:42px;white-space:nowrap;letter-spacing:-.8px">${esc(ph.model)}</div>${eu ? `<div style="font-size:22px;font-weight:500;height:28px;line-height:20px;white-space:nowrap">${esc(ph.eu_name || "")}</div>` : ""}${rows}<div class="dash" style="margin-top:${eu ? 8 : 0}px"></div>
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;line-height:56px"><span style="font-size:43px;font-weight:700;letter-spacing:-2px">${usd(ph.usd)}</span><span style="font-size:22px;font-weight:500;letter-spacing:-.5px">${eur(ph.eur)}</span></div></div>`; };

const euExtra = p => p.iphone.eu_name || p.android.eu_name ? 36 : 0; // extra line for the European model name
const comparison = p => {
  const top = 1064, h = 1466 - top + euExtra(p);
  const head = (x, w) => `<div class="abs anton" style="left:${x}px;top:186px;font-size:100px;line-height:104px;white-space:nowrap">${w.map(esc).join("<br>")}</div>`;
  return `${icon(false, 149, 208, 58)}${head(226, T.left_headline)}${icon(true, 594, 208, 64)}${head(680, T.right_headline)}
  ${paper(CX - 8 - receiptW, top, receiptW, h, "l" + p.pair, receipt(p, "android"), 3)}${paper(CX + 8, top, receiptW, h, "r" + p.pair, receipt(p, "iphone"), 8)}${phones(top - 38, p.phone_height || 602, p.android.image, p.iphone.image)}`;
};

// Tilted pair: back and front of the same phone, overlapping. H = phone height
const duo = (p, H) => { if (p.pair) return `<g transform="translate(${p.x} ${p.y}) rotate(${p.tilt})"><image href="${img(p.pair)}" x="-300" y="${-p.h / 2}" width="600" height="${p.h}" preserveAspectRatio="xMidYMid meet"/></g>`;
  const W = H * .484, SHIFT = H * .298, at = (n, x) => `<image href="${img(n)}" x="${x}" y="${-H / 2}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet"/>`, l = -(W + SHIFT) / 2, back = at(p.back, l), front = at(p.front, l + SHIFT);
  return `<g transform="translate(${p.x} ${p.y}) rotate(${p.tilt})">${p.backInFront ? front + back : back + front}</g>`; };

// Cover: centred lines with cross and tick, edition + part, two tilted pairs
const cover = () => { const c = T.cover;
  // same cross and tick as on the comparison slides, scaled up
  const mark = ok => { const s = ok ? 64 : 58, k = 1.62; return `<svg viewBox="-5 -5 ${s + 10} ${s + 10}" style="position:static;width:${(s + 10) * k}px;height:${(s + 10) * k}px;flex:none">${icon(ok, 0, 0, s).replace(/<\/?svg[^>]*>/g, '')}</svg>`; };
  const line = (y, t, extra = '') => `<div class="abs" style="left:140px;width:800px;top:${y}px;height:124px;display:flex;justify-content:center;align-items:center;gap:22px;white-space:nowrap">${t}${extra}</div>`;
  const big = t => `<span class="anton" style="font-size:121px">${esc(t)}</span>`;
  return `${line(172, big(c.line1), mark(false))}${line(320, big(c.line2), mark(true))}
  ${line(484, `<span class="anton" style="font-size:84px;background:#fff;color:${INK};padding:7px 16px 9px">${esc(c.part)}</span>`)}
  ${line(620, `<span class="anton fit" data-w="790" style="font-size:80px">${esc(c.edition)}</span>`)}
  <svg width="1080" height="1920">${c.phones.map(p => duo(p, 512)).join('')}</svg>`; };

// Last slide: big headline, tilted front+back phone pairs overlapping below (listed back to front in the JSON)
const ending = () => { const e = T.ending, light = e.background === 'light', ink = light ? INK : '#fff';
  return `${light ? `<div class="abs" style="inset:-300px 0;background:${PAPER}">${tex(11)}</div>` : ''}
  ${e.headline.map((t, i) => `<div class="abs anton" style="left:140px;top:${166 + i * 164}px;font-size:150px;white-space:nowrap;color:${ink}">${esc(t)}</div>`).join('')}
  <svg width="1080" height="1920">${e.phones.map(p => duo(p, 430)).join('')}</svg>`; };

const total = D.pairs.length + 2;
// moves each slide down as one block so its content is vertically centred (middle = 960)
const shift = n => n === 1 ? 157 : n === total ? 147 : 131 - euExtra(D.pairs[n - 2]) / 2;
const slides = [cover, ...D.pairs.map((p, i) => () => comparison(p)), ending];
const want = process.argv.slice(2).map(Number), list = want.length ? want : slides.map((_, i) => i + 1);
const out = path.join(here, want.length ? 'preview' : 'final'); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome', args: ['--disable-lcd-text'] });
await Promise.all(list.map(async n => {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.setContent(`<!doctype html><style>${css}</style><body>${defs}<div class="abs" style="left:0;top:${shift(n)}px;width:1080px;height:1920px">${slides[n - 1]()}</div></body>`, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; for (const e of document.querySelectorAll('.fit')) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * e.dataset.w / e.getBoundingClientRect().width + 'px'; });
  const p = D.pairs[n - 2], text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  const expect = p ? [p.iphone, p.android].flatMap(d => [d.model, usd(d.usd), eur(d.eur), d.eu_name].filter(Boolean)).concat(p.specs.filter(s => !s.hide).flatMap(s => [s.label, s.iphone, s.android])) : n === total ? T.ending.headline : [T.cover.line1, T.cover.line2, T.cover.edition, T.cover.part];
  const missing = expect.filter(e => !text.includes(String(e).replace(/'/g, '’')));
  const bad = await page.evaluate(() => [...document.querySelectorAll('.in,.abs')].flatMap(box => { const paper = box.closest('.paper')?.getBoundingClientRect(), b = paper ? { l: paper.left + 20, r: paper.right - 20, t: paper.top, b: paper.bottom - 12 } : { l: 138, r: 942, t: 300, b: 1620 }; return [...box.querySelectorAll('b,span,div'), box].filter(e => !e.children.length).filter(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return q.width && (q.left < b.l || q.right > b.r || q.top < b.t - 30 || q.bottom > b.b + 30); }).map(e => e.textContent); }));
  console.log(`slide ${n}: ${expect.length} values checked, missing: ${missing.join(' | ') || 'none'}, out of bounds: ${bad.join(' | ') || 'none'}`);
  const f = path.join(out, `${String(n).padStart(2, '0')}.png`); await page.screenshot({ path: f }); console.log(f);
}));
await browser.close();
if (!want.length) { // overview of all slides
  const tw = 432, th = 768, g = 24, cols = 4, rowsN = Math.ceil(list.length / cols);
  const tiles = await Promise.all(list.map(async (n, i) => ({ input: await sharp(path.join(out, `${String(n).padStart(2, '0')}.png`)).resize(tw, th).toBuffer(), left: g + (i % cols) * (tw + g), top: g + Math.floor(i / cols) * (th + g) })));
  await sharp({ create: { width: g + cols * (tw + g), height: g + rowsN * (th + g), channels: 3, background: '#3a3a3a' } }).composite(tiles).png().toFile(path.join(here, 'overview.png'));
}
