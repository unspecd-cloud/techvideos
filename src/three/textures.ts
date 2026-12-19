import * as THREE from "three";

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { c, ctx };
};

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

/** Abstract, brand-free wallpaper for the screen. */
export const wallpaperTexture = (a: string, b: string, frontCamera: "punch-hole" | "island" = "punch-hole", sparkle = 0.12): THREE.CanvasTexture => {
  const W = 512;
  const H = 1080;
  const { c, ctx } = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, "#04060c");
  g.addColorStop(0.45, a);
  g.addColorStop(1, "#05040a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const blob = (x: number, y: number, r: number, col: string, alpha: number) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  };
  blob(W * 0.75, H * 0.3, W * 0.9, b, 0.75);
  blob(W * 0.2, H * 0.72, W * 0.8, a, 0.9);
  if (sparkle > 0) blob(W * 0.55, H * 0.55, W * 0.35, "#ffffff", sparkle);

  ctx.fillStyle = "#000";
  ctx.beginPath();
  if (frontCamera === "island") {
    // Pill-shaped front sensor housing.
    ctx.roundRect(W / 2 - 62, 22, 124, 36, 18);
  } else {
    // Punch-hole front camera (generic, not brand specific).
    ctx.arc(W / 2, 34, 13, 0, Math.PI * 2);
  }
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * Soft glow halo around the screen (a rounded rectangle). The texture covers
 * the screen plus `spread` world units on every side; the inside is cleared so
 * light only blooms outward from the screen edge.
 */
export const screenGlowTexture = (
  screenW: number,
  screenH: number,
  radius: number,
  spread: number,
  color: string,
): THREE.CanvasTexture => {
  const PX = 420; // pixels per world unit
  const W = Math.round((screenW + spread * 2) * PX);
  const H = Math.round((screenH + spread * 2) * PX);
  const pad = spread * PX;
  const { c, ctx } = canvas(W, H);
  const draw = () => roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius * PX);
  ctx.shadowColor = color;
  ctx.shadowBlur = pad * 0.7;
  ctx.fillStyle = color;
  draw();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = "destination-out";
  draw();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/** Radial soft blob used as a contact shadow under floating devices. */
let shadowTex: THREE.CanvasTexture | null = null;
export const contactShadowTexture = (): THREE.CanvasTexture => {
  if (shadowTex) return shadowTex;
  const S = 256;
  const { c, ctx } = canvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(0,0,0,0.85)");
  g.addColorStop(0.45, "rgba(0,0,0,0.35)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
};
