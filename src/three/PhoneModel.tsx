import React, { useMemo } from "react";
import * as THREE from "three";
import { roundedPlaneGeometry, roundedSlabGeometry } from "./geometry";
import {
  anodizedMaterial,
  backGlassMaterial,
  frameMaterial,
  frontGlassMaterial,
  insetGlassMaterial,
  lensCoreMaterial,
  lensGlassMaterial,
  tintedTitaniumMaterial,
} from "./materials";
import { screenGlowTexture, wallpaperTexture } from "./textures";
import type { CameraLayout, LensPosition, PhoneBlueprint, PhoneConfig } from "./types";
import { BlueprintPhone, type PhoneScreen } from "./BlueprintPhone";
import { COLORS } from "../theme";

/** Base dimensions at size = 1 (world units). */
const BASE = { width: 0.96, height: 2.0, depth: 0.105 };
/** World units per millimetre when `dimensionsMm` is given (150 mm = 2 units). */
export const UNITS_PER_MM = 2 / 150;
const GLOW_SPREAD = 0.14;

type BumpSpec = { w: number; h: number; r: number; lenses: LensPosition[] };

const bumpFor = (cam: CameraLayout, bodyW: number): BumpSpec => {
  const layout = cam.layout ?? (cam.lenses === 3 ? "triangle" : "vertical");
  const n = cam.lenses;
  let spec: BumpSpec;
  if (layout === "triangle") {
    const s = bodyW * 0.5;
    spec = {
      w: s,
      h: s,
      r: s * 0.28,
      lenses:
        n === 3
          ? [
              [-0.22, 0.22],
              [-0.22, -0.22],
              [0.24, 0],
            ]
          : [
              [-0.2, 0.2],
              [0.2, -0.2],
            ],
    };
  } else if (layout === "row") {
    spec = {
      w: bodyW * (n === 3 ? 0.78 : 0.56),
      h: bodyW * 0.27,
      r: bodyW * 0.135,
      lenses: n === 3 ? [[-0.33, 0], [0, 0], [0.33, 0]] : [[-0.25, 0], [0.25, 0]],
    };
  } else {
    spec = {
      w: bodyW * 0.27,
      h: bodyW * (n === 3 ? 0.78 : 0.56),
      r: bodyW * 0.135,
      lenses: n === 3 ? [[0, 0.33], [0, 0], [0, -0.33]] : [[0, 0.25], [0, -0.25]],
    };
  }
  if (cam.positions) spec.lenses = [...cam.positions];
  return spec;
};

const Lens: React.FC<{
  radius: number;
  ring: THREE.Material;
  glass: THREE.Material;
  core: THREE.Material;
}> = ({ radius, ring, glass, core }) => (
  // Cylinders point along Y; rotate so they face out of the back (-Z).
  <group rotation={[-Math.PI / 2, 0, 0]}>
    <mesh material={ring} castShadow position={[0, 0.014, 0]}>
      <cylinderGeometry args={[radius, radius * 1.04, 0.028, 64]} />
    </mesh>
    <mesh material={glass} position={[0, 0.03, 0]}>
      <cylinderGeometry args={[radius * 0.8, radius * 0.8, 0.006, 64]} />
    </mesh>
    <mesh material={core} position={[0, 0.034, 0]}>
      <cylinderGeometry args={[radius * 0.32, radius * 0.32, 0.002, 32]} />
    </mesh>
  </group>
);

/** Small flush disc on the back (flash, LiDAR, mic). Faces -Z. */
const Disc: React.FC<{ position: [number, number, number]; r: number; color: string; emissive?: number; roughness?: number }> = ({
  position,
  r,
  color,
  emissive = 0,
  roughness = 0.25,
}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
    <cylinderGeometry args={[r, r, 0.008, 32]} />
    <meshPhysicalMaterial color={color} roughness={roughness} clearcoat={1} emissive={color} emissiveIntensity={emissive} />
  </mesh>
);

export type PhoneModelProps = PhoneConfig & {
  /** Extra emissive pulse (0..1) for highlight moments. */
  highlight?: number;
} & Omit<React.ComponentProps<"group">, "children">;

/**
 * Millimetre-accurate variant: pass a PhoneBlueprint (official dimensions,
 * exact lens positions, stylus, front camera). Rendered in the same world
 * units as every other device (UNITS_PER_MM), no screen halo, neutral wallpaper.
 */
export type BlueprintPhoneModelProps = {
  blueprint: PhoneBlueprint;
  /** Back / body colour. */
  color: string;
  frameColor?: string;
  size?: number;
  screenGlow?: number;
  /** How far the stylus is pulled out, mm. */
  stylusOut?: number;
  /** Screen content + brightness (see three/screen.ts). */
  screen?: PhoneScreen;
  /** USB-C cable: 0 = away, 1 = plugged in. */
  cable?: number;
} & Omit<React.ComponentProps<"group">, "children">;

/**
 * <PhoneModel> renders either a parametric phone (PhoneConfig: colour, size,
 * corner radius, frame material, camera layout…) or, with `blueprint`, an
 * exact model of a specific phone.
 */
export const PhoneModel: React.FC<PhoneModelProps | BlueprintPhoneModelProps> = (props) => {
  if ("blueprint" in props) {
    const { blueprint, color, frameColor, size = 1, screenGlow, stylusOut, screen, cable, ...group } = props;
    return (
      <group {...group}>
        <group scale={size * UNITS_PER_MM}>
          <BlueprintPhone
            spec={blueprint}
            bodyColor={color}
            frameColor={frameColor ?? color}
            screenGlow={screenGlow}
            stylusOut={stylusOut}
            screen={screen}
            cable={cable}
          />
        </group>
      </group>
    );
  }
  return <ParametricPhone {...props} />;
};

/**
 * Procedural smartphone without logos.
 * Rounded slab body, black front glass with a screen, and either a camera
 * island on a glass back or a full-width camera plateau (unibody).
 */
const ParametricPhone: React.FC<PhoneModelProps> = ({
  color,
  size = 1,
  camera,
  frameMaterial: frameKind,
  cornerRadius = 0.15,
  screenGlow = 1,
  wallpaper = [COLORS.accent, "#7a4dff"],
  highlight = 0,
  dimensionsMm,
  design = "island",
  frameColor,
  backFinish = "glass",
  lidar = false,
  haloGlow = 1,
  frontCamera = "punch-hole",
  ...groupProps
}) => {
  const W = dimensionsMm ? dimensionsMm.width * UNITS_PER_MM : BASE.width;
  const H = dimensionsMm ? dimensionsMm.height * UNITS_PER_MM : BASE.height;
  const D = dimensionsMm ? dimensionsMm.depth * UNITS_PER_MM : BASE.depth;
  const radius = Math.max(0.02, Math.min(0.5, cornerRadius) * W);

  const geo = useMemo(() => {
    const bezel = 0.028;
    const screenW = W - 0.03 - bezel * 2;
    const screenH = H - 0.03 - bezel * 2;
    const screenR = Math.max(0.01, radius - 0.015 - bezel);
    const bump = bumpFor(camera, W);
    // Plateau: full width (small margin), top ~28% of the back.
    const pm = 0.022;
    const plateauW = W - pm * 2;
    const plateauH = H * 0.285;
    const glassTop = H / 2 - pm - plateauH - 0.035;
    const glassBottom = -H / 2 + 0.05;
    return {
      body: roundedSlabGeometry(W, H, D, radius),
      front: roundedPlaneGeometry(W - 0.03, H - 0.03, radius - 0.015),
      screen: roundedPlaneGeometry(screenW, screenH, screenR),
      glow: new THREE.PlaneGeometry(screenW + GLOW_SPREAD * 2, screenH + GLOW_SPREAD * 2),
      screenW,
      screenH,
      screenR,
      back: roundedPlaneGeometry(W - 0.03, H - 0.03, radius - 0.015),
      bump,
      bumpBody: roundedSlabGeometry(bump.w, bump.h, 0.045, bump.r, 0.016),
      plateau: roundedSlabGeometry(plateauW, plateauH, 0.05, radius - pm, 0.02),
      plateauW,
      plateauH,
      pm,
      glassPanel: roundedPlaneGeometry(W - 0.1, glassTop - glassBottom, 0.05),
      glassCenterY: (glassTop + glassBottom) / 2,
    };
  }, [W, H, D, radius, camera]);

  const mats = useMemo(() => {
    const unibody = design === "plateau" || backFinish === "anodized";
    const frame = unibody
      ? anodizedMaterial(color, 0.32)
      : frameColor
        ? tintedTitaniumMaterial(frameColor)
        : frameMaterial(frameKind, color);
    return {
      frame,
      back: unibody ? anodizedMaterial(color) : backGlassMaterial(color),
      front: frontGlassMaterial(),
      bump: unibody ? anodizedMaterial(color, 0.34) : backGlassMaterial(new THREE.Color(color).multiplyScalar(0.92).getStyle()),
      ring: unibody ? anodizedMaterial(color, 0.22) : frameColor ? tintedTitaniumMaterial(frameColor) : frameMaterial(frameKind === "glass" ? "aluminum" : frameKind, color),
      glassPanel: insetGlassMaterial(new THREE.Color(color).multiplyScalar(0.8).getStyle()),
      lensGlass: lensGlassMaterial(),
      lensCore: lensCoreMaterial(),
    };
  }, [frameKind, color, design, backFinish, frameColor]);

  const tex = useMemo(
    () => ({
      wall: wallpaperTexture(wallpaper[0], wallpaper[1], frontCamera, haloGlow > 0.5 ? 0.12 : 0.05),
      glow: screenGlowTexture(geo.screenW, geo.screenH, geo.screenR, GLOW_SPREAD, COLORS.accent),
    }),
    [wallpaper, geo, frontCamera, haloGlow],
  );

  const bump = geo.bump;
  const lensR = camera.lensRadius ?? Math.min(bump.w, bump.h) * (camera.layout === "triangle" || !camera.layout ? 0.2 : 0.36);
  const margin = W * 0.07;
  const isPlateau = design === "plateau";
  const bumpX = isPlateau
    ? W / 2 - geo.pm - 0.02 - bump.w / 2
    : {
        // Seen from the back, "left" is local +X.
        "top-left": W / 2 - margin - bump.w / 2,
        "top-center": 0,
        "top-right": -(W / 2 - margin - bump.w / 2),
      }[camera.bumpPosition ?? "top-left"];
  const bumpY = isPlateau ? H / 2 - geo.pm - geo.plateauH / 2 : H / 2 - margin - bump.h / 2;

  const layoutKind = camera.layout ?? (camera.lenses === 3 ? "triangle" : "vertical");
  const flashPos: [number, number, number] =
    layoutKind === "vertical"
      ? [0, -bump.h / 2 - 0.07, 0.004]
      : layoutKind === "triangle"
        ? [-(bump.w / 2 + 0.07), bump.h * 0.22, 0.004]
        : [-(bump.w / 2 + 0.07), 0, 0.004];

  const glowStrength = screenGlow * (0.9 + highlight * 0.8);
  const haloOpacity = Math.min(1, 0.45 * glowStrength * haloGlow);
  const backZ = -D / 2;

  return (
    <group scale={size} {...groupProps}>
      {/* Body / frame */}
      <mesh geometry={geo.body} material={mats.frame} castShadow receiveShadow />

      {/* Front glass + screen */}
      <mesh geometry={geo.front} material={mats.front} position={[0, 0, D / 2 + 0.0008]} />
      <mesh geometry={geo.screen} position={[0, 0, D / 2 + 0.0016]}>
        <meshStandardMaterial
          map={tex.wall}
          emissiveMap={tex.wall}
          emissive="#ffffff"
          emissiveIntensity={0.85 * glowStrength}
          roughness={0.08}
          metalness={0}
          toneMapped={false}
        />
      </mesh>
      {haloOpacity > 0.001 ? (
        <mesh geometry={geo.glow} position={[0, 0, D / 2 + 0.002]} renderOrder={2}>
          <meshBasicMaterial map={tex.glow} transparent opacity={haloOpacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ) : null}

      {/* Back surface */}
      <mesh geometry={geo.back} material={mats.back} position={[0, 0, backZ - 0.0008]} rotation={[0, Math.PI, 0]} receiveShadow />

      {isPlateau ? (
        <>
          {/* Full-width camera plateau */}
          <mesh geometry={geo.plateau} material={mats.bump} position={[0, bumpY, backZ - 0.008]} castShadow />
          {/* Glass panel set into the aluminum back */}
          <mesh geometry={geo.glassPanel} material={mats.glassPanel} position={[0, geo.glassCenterY, backZ - 0.0016]} rotation={[0, Math.PI, 0]} />
          <group position={[bumpX, bumpY, backZ - 0.012]}>
            {bump.lenses.map(([lx, ly], i) => (
              <group key={i} position={[-lx * bump.w, ly * bump.h, -0.022]}>
                <Lens radius={lensR} ring={mats.ring} glass={mats.lensGlass} core={mats.lensCore} />
              </group>
            ))}
          </group>
          {/* Flash, mic, LiDAR on the far side of the plateau */}
          <Disc position={[-(W / 2 - geo.pm - 0.13), bumpY + geo.plateauH * 0.2, backZ - 0.036]} r={0.042} color="#efe6d2" emissive={0.15} />
          <Disc position={[-(W / 2 - geo.pm - 0.13), bumpY + geo.plateauH * 0.02, backZ - 0.036]} r={0.008} color="#050505" roughness={0.8} />
          <Disc position={[-(W / 2 - geo.pm - 0.13), bumpY - geo.plateauH * 0.2, backZ - 0.036]} r={0.04} color="#08080a" roughness={0.15} />
        </>
      ) : (
        <group position={[bumpX, bumpY, backZ - 0.012]}>
          <mesh geometry={geo.bumpBody} material={mats.bump} castShadow />
          {bump.lenses.map(([lx, ly], i) => (
            // Back-facing: mirror X so positions read naturally from behind.
            <group key={i} position={[-lx * bump.w, ly * bump.h, -0.022]}>
              <Lens radius={lensR} ring={mats.ring} glass={mats.lensGlass} core={mats.lensCore} />
            </group>
          ))}
          {lidar && layoutKind === "triangle" ? (
            <>
              <Disc position={[-0.3 * bump.w, 0.3 * bump.h, -0.024]} r={0.034} color="#efe6d2" emissive={0.15} />
              <Disc position={[-0.3 * bump.w, -0.3 * bump.h, -0.024]} r={0.032} color="#08080a" roughness={0.15} />
            </>
          ) : (
            <Disc position={[flashPos[0], flashPos[1], flashPos[2]]} r={0.028} color="#f4ecd8" emissive={0.25} roughness={0.3} />
          )}
        </group>
      )}

      {/* Side buttons */}
      <mesh material={mats.frame} position={[W / 2 + 0.006, H * 0.19, 0]} castShadow>
        <boxGeometry args={[0.018, H * 0.13, D * 0.38]} />
      </mesh>
      <mesh material={mats.frame} position={[W / 2 + 0.005, -H * 0.17, 0]} castShadow>
        <boxGeometry args={[0.014, H * 0.09, D * 0.4]} />
      </mesh>
      <mesh material={mats.frame} position={[-W / 2 - 0.006, H * 0.25, 0]} castShadow>
        <boxGeometry args={[0.018, H * 0.08, D * 0.38]} />
      </mesh>
      <mesh material={mats.frame} position={[-W / 2 - 0.006, H * 0.14, 0]} castShadow>
        <boxGeometry args={[0.018, H * 0.08, D * 0.38]} />
      </mesh>
    </group>
  );
};
