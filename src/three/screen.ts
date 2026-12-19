import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender } from "remotion";

/**
 * Screen content system.
 *
 * A phone screen is a canvas texture that is redrawn every frame, so it can
 * show a wallpaper, a UI, or a crossfade between them. BlueprintPhone shows
 * it as an emissive surface (with the cutouts in black on top and a glass
 * layer above that), and `level` controls the brightness over time.
 */

const cache = new Map<string, HTMLImageElement>();

/** Load an image once; the render waits until it is decoded. */
export const useScreenImage = (src: string) => {
  const [img, setImg] = useState<HTMLImageElement | null>(() => cache.get(src) ?? null);
  const [handle] = useState(() => (cache.has(src) ? null : delayRender(`screen image ${src}`)));
  useEffect(() => {
    if (img) return;
    const i = new Image();
    i.onload = () => {
      cache.set(src, i);
      setImg(i);
      if (handle !== null) continueRender(handle);
    };
    i.onerror = () => cancelRender(new Error(`Screen image missing: ${src}`));
    i.src = src;
  }, [src, img, handle]);
  return img;
};

export type ScreenSurface = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  w: number;
  h: number;
};

/** A canvas texture with the screen's aspect ratio (width/height in mm). */
export const useScreenSurface = (widthMm: number, heightMm: number, px = 720): ScreenSurface =>
  useMemo(() => {
    const w = px;
    const h = Math.round((px * heightMm) / widthMm);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return { canvas, ctx, texture, w, h };
  }, [widthMm, heightMm, px]);

/** Draw an image to fill the canvas (cover), centred. */
export const drawCover = (s: ScreenSurface, img: HTMLImageElement, alpha = 1) => {
  const r = Math.max(s.w / img.width, s.h / img.height);
  const dw = img.width * r;
  const dh = img.height * r;
  s.ctx.globalAlpha = alpha;
  s.ctx.drawImage(img, (s.w - dw) / 2, (s.h - dh) / 2, dw, dh);
  s.ctx.globalAlpha = 1;
};

/** Average colour of an image (for the light the screen throws around it). */
export const averageColor = (img: HTMLImageElement | null) => {
  if (!img) return new THREE.Color("#8a8f99");
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 8;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0, 8, 8);
  const d = g.getImageData(0, 0, 8, 8).data;
  let r = 0;
  let gg = 0;
  let b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    gg += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
};
