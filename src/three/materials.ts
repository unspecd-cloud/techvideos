import * as THREE from "three";
import type { FrameMaterial } from "./types";

/**
 * Physically based material presets. All devices share these so the whole
 * channel has one consistent "studio product shot" look.
 */
export const frameMaterial = (kind: FrameMaterial, deviceColor: string): THREE.MeshPhysicalMaterial => {
  const base = new THREE.Color(deviceColor);
  switch (kind) {
    case "titanium": {
      // Natural titanium: grey, slightly warm, picks up a hint of the body colour.
      const c = new THREE.Color("#8d8b88").lerp(base, 0.28);
      return new THREE.MeshPhysicalMaterial({
        color: c,
        metalness: 1,
        roughness: 0.34,
        clearcoat: 0.25,
        clearcoatRoughness: 0.4,
      });
    }
    case "aluminum": {
      const c = base.clone().lerp(new THREE.Color("#d9dbe0"), 0.35);
      return new THREE.MeshPhysicalMaterial({
        color: c,
        metalness: 1,
        roughness: 0.2,
      });
    }
    case "glass":
      return new THREE.MeshPhysicalMaterial({
        color: base,
        metalness: 0.05,
        roughness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        ior: 1.5,
        specularIntensity: 1,
      });
  }
};

/** Frosted back glass in the device colour. */
export const backGlassMaterial = (deviceColor: string): THREE.MeshPhysicalMaterial =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(deviceColor),
    metalness: 0.15,
    roughness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    sheen: 0.3,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color("#ffffff"),
  });

/** Black front glass / bezel. */
export const frontGlassMaterial = (): THREE.MeshPhysicalMaterial =>
  new THREE.MeshPhysicalMaterial({
    color: "#050506",
    metalness: 0,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  });

/** Camera lens glass with a subtle anti-reflection coating shimmer. */
export const lensGlassMaterial = (): THREE.MeshPhysicalMaterial =>
  new THREE.MeshPhysicalMaterial({
    color: "#06070a",
    metalness: 0.2,
    roughness: 0.03,
    clearcoat: 1,
    clearcoatRoughness: 0,
    iridescence: 1,
    iridescenceIOR: 1.35,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 420,
  });

export const lensCoreMaterial = (): THREE.MeshPhysicalMaterial =>
  new THREE.MeshPhysicalMaterial({
    color: "#0b1530",
    metalness: 0.6,
    roughness: 0.15,
    clearcoat: 1,
  });

/** Anodized aluminum (unibody designs): satin metal tinted by the finish colour. */
export const anodizedMaterial = (color: string, roughness = 0.42): THREE.MeshPhysicalMaterial =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: 0.6,
    roughness,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
  });

/** Titanium frame in a specific tint (e.g. a titanium finish colour). */
export const tintedTitaniumMaterial = (color: string): THREE.MeshPhysicalMaterial =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: 1,
    roughness: 0.3,
    clearcoat: 0.2,
    clearcoatRoughness: 0.35,
  });

/** Ceramic-shield style glass panel set into an aluminum back. */
export const insetGlassMaterial = (color: string): THREE.MeshPhysicalMaterial =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: 0.3,
    roughness: 0.55,
    clearcoat: 0.6,
    clearcoatRoughness: 0.3,
  });

/**
 * Blueprint (product-shot) materials: physically based, tuned for ProductStudio.
 * Values are tuned for the studio environment in Studio.tsx:
 * no pure-black plastic, no mirror chrome, real roughness everywhere.
 */

export const bpFrameMetal = (color: string, polish: number) =>
  new THREE.MeshPhysicalMaterial({
    color,
    metalness: 1,
    roughness: THREE.MathUtils.lerp(0.42, 0.16, polish),
    envMapIntensity: 1.0,
  });

export const bpAnodized = (color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.78,
    roughness: 0.46,
    clearcoat: 0.25,
    clearcoatRoughness: 0.55,
    envMapIntensity: 0.95,
  });

/** Frosted (matte) glass back. */
export const bpMatteGlass = (color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.08,
    roughness: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.32,
    ior: 1.5,
    sheen: 0.08,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color("#ffffff"),
    envMapIntensity: 0.8,
  });

/** Glossy glass window (color matched to the body). */
export const bpGlossGlass = (color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.6,
    roughness: 0.4,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.0,
  });

export const bpLensGlass = () =>
  new THREE.MeshPhysicalMaterial({
    color: "#04060b",
    metalness: 0.2,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    iridescence: 0.55,
    iridescenceIOR: 1.35,
    iridescenceThicknessMinimum: 280,
    iridescenceThicknessMaximum: 420,
    envMapIntensity: 0.15,
  });

/** Transparent cover glass over the lens: only reflections, no tint. */
export const bpCoverGlass = () =>
  new THREE.MeshPhysicalMaterial({
    color: "#000000",
    metalness: 0,
    roughness: 0.04,
    transparent: true,
    opacity: 0.3,
    clearcoat: 0.6,
    clearcoatRoughness: 0.05,
    iridescence: 0.4,
    iridescenceIOR: 1.3,
    envMapIntensity: 0.55,
  });

export const bpLensInterior = () =>
  new THREE.MeshStandardMaterial({ color: "#010101", metalness: 0, roughness: 0.9, envMapIntensity: 0.2 });

export const bpFlashLens = () =>
  new THREE.MeshPhysicalMaterial({
    color: "#cfc8b8",
    metalness: 0,
    roughness: 0.38,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    transmission: 0,
    envMapIntensity: 0.8,
  });

export const bpScreenGlass = (map: THREE.Texture) =>
  new THREE.MeshPhysicalMaterial({
    color: "#020203",
    emissive: "#ffffff",
    emissiveMap: map,
    emissiveIntensity: 0.32,
    metalness: 0,
    roughness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.12,
  });

export const bpBlackBorder = () =>
  new THREE.MeshPhysicalMaterial({
    color: "#030304",
    metalness: 0,
    roughness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.03,
    envMapIntensity: 0.8,
  });

/** Neutral, brand-free wallpaper: a soft dark gradient (same for every device). */
let wallpaper: THREE.CanvasTexture | null = null;
export const bpNeutralWallpaper = () => {
  if (wallpaper) return wallpaper;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const lin = g.createLinearGradient(0, 0, 0, 1024);
  lin.addColorStop(0, "#1b2230");
  lin.addColorStop(0.55, "#0d1016");
  lin.addColorStop(1, "#08090c");
  g.fillStyle = lin;
  g.fillRect(0, 0, 512, 1024);
  const rad = g.createRadialGradient(256, 330, 10, 256, 330, 520);
  rad.addColorStop(0, "rgba(120,140,170,0.35)");
  rad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 512, 1024);
  wallpaper = new THREE.CanvasTexture(c);
  wallpaper.colorSpace = THREE.SRGBColorSpace;
  return wallpaper;
};

/** Soft radial shadow used as a contact shadow on the floor. */
let shadowTex: THREE.CanvasTexture | null = null;
export const bpSoftShadow = () => {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const rad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  rad.addColorStop(0, "rgba(0,0,0,0.85)");
  rad.addColorStop(0.35, "rgba(0,0,0,0.5)");
  rad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 256, 256);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
};
