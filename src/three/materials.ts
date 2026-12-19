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
    iridescenceThicknessRange: [180, 420],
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
