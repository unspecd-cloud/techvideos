import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree, type ThreeElements } from "@react-three/fiber";
import type { BlueprintLens as Lens, PhoneBlueprint as PhoneSpec } from "./types";
import {
  continuousRectShape as continuousRect,
  cornerRectShape as roundedRect,
  flatShapeGeometry as flat,
  outlineSlabGeometry as roundedSlab,
  roundedLensRingGeometry as lensRing,
  sideButtonGeometry,
} from "./geometry";
import {
  bpAnodized as anodized,
  bpFrameMetal as frameMetal,
  bpGlossGlass as glossGlass,
  bpLensInterior as lensInterior,
  bpFlashLens as flashLens,
  bpMatteGlass as matteGlass,
  bpNeutralWallpaper as neutralWallpaper,
} from "./materials";

export type PhoneScreen = {
  /** What the display shows (redrawn by the caller). */
  texture: THREE.Texture;
  /** Brightness: 0 = off, 1 = normal indoor brightness, >1 = brighter (peak). */
  level: number;
};

export type BlueprintPhoneProps = {
  spec: PhoneSpec;
  /** Body / back color (already resolved, may be mid-crossfade). */
  bodyColor: string;
  frameColor: string;
  /** Screen content + brightness. Without it a neutral dark wallpaper is shown. */
  screen?: PhoneScreen;
  /** Legacy brightness multiplier when no `screen` is given. */
  screenGlow?: number;
  /** How far the stylus is pulled out, mm. */
  stylusOut?: number;
  /** USB-C cable: 0 = away (out of view), 1 = plugged in. */
  cable?: number;
} & ThreeElements["group"];

const Z_EPS = 0.03;

/**
 * Clear glass: adds its reflections on top of what is behind it, and leaves
 * the canvas alpha alone (plain additive blending would also add alpha and
 * let the page background show through).
 */
const REFLECTION_ONLY = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;

/** Screen rectangle (inside the bezel) for a blueprint, in mm. */
export const screenSize = (spec: PhoneSpec) => {
  const sIn = spec.edgeRadius + 0.25 + spec.bezel;
  return { width: spec.dimensions.width - 2 * sIn, height: spec.dimensions.height - 2 * sIn, inset: sIn };
};

/**
 * Procedural phone, built from the PhoneSpec only: proportions, corners,
 * edge rounding, frame material, camera layout, buttons. No logos, no images
 * on the body. Front (display) faces +Z, back faces -Z, up is +Y. Units: mm.
 *
 * Display stack (front to back): glass (reflections only, additive) →
 * camera cutouts (black) → emissive content → black border.
 */
export const BlueprintPhone: React.FC<BlueprintPhoneProps> = ({
  spec,
  bodyColor,
  frameColor,
  screen,
  screenGlow = 1,
  stylusOut = 0,
  cable = 0,
  ...group
}) => {
  const { width: W, height: H, thickness: T } = spec.dimensions;
  const outline = spec.back === "anodized-aluminum" ? continuousRect : roundedRect;
  const isAluBack = spec.back === "anodized-aluminum";

  const geo = useMemo(() => {
    const body = roundedSlab(outline as never, W, H, T, spec.cornerRadius, spec.edgeRadius, 8);
    const inset = spec.edgeRadius + 0.25;
    const panel = flat(outline(W - 2 * inset, H - 2 * inset, spec.cornerRadius - inset));
    const s = screenSize(spec);
    const screenGeo = flat(outline(s.width, s.height, Math.max(spec.cornerRadius - s.inset, 1)));
    const btnDepth = Math.min(T * 0.42, 3.4);
    const buttons = spec.buttons.map((b) => sideButtonGeometry(b.length, btnDepth, 0.55));
    return { body, panel, screen: screenGeo, buttons };
  }, [spec, W, H, T, outline]);

  const mat = useMemo(() => {
    const ringBody = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      metalness: 0.85,
      roughness: 0.26,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
    });
    return {
      frame: isAluBack ? anodized(frameColor) : frameMetal(frameColor, spec.framePolish),
      back: isAluBack ? anodized(bodyColor) : matteGlass(bodyColor),
      window: glossGlass(bodyColor),
      plateau: anodized(bodyColor),
      ring: spec.camera.ringFinish === "body" ? ringBody : frameMetal(frameColor, 0.8),
      element: new THREE.MeshPhysicalMaterial({
        color: "#020309",
        metalness: 0,
        roughness: 0.06,
        iridescence: 0.35,
        iridescenceIOR: 1.3,
        envMapIntensity: 0.1,
      }),
      glint: new THREE.MeshBasicMaterial({ color: "#26346f", transparent: true, opacity: 0.35, depthWrite: false }),
      elementRing: new THREE.MeshPhysicalMaterial({ color: "#0a0b0e", metalness: 1, roughness: 0.3, envMapIntensity: 0.45 }),
      barrel: lensInterior(),
      cover: new THREE.MeshPhysicalMaterial({
        color: "#000000",
        roughness: 0.03,
        metalness: 0,
        clearcoat: 0.4,
        clearcoatRoughness: 0.03,
        ...REFLECTION_ONLY,
        envMapIntensity: 0.07,
      }),
      flash: flashLens(),
      sensor: new THREE.MeshPhysicalMaterial({ color: "#030304", roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.08, envMapIntensity: 0.3 }),
      border: new THREE.MeshStandardMaterial({ color: "#020203", roughness: 0.6, metalness: 0, envMapIntensity: 0.05 }),
      content: new THREE.MeshBasicMaterial({ map: neutralWallpaper(), toneMapped: true }),
      cutout: new THREE.MeshBasicMaterial({ color: "#000000" }),
      glass: new THREE.MeshPhysicalMaterial({
        color: "#000000",
        roughness: 0.07,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        ...REFLECTION_ONLY,
        envMapIntensity: 0.12,
      }),
      port: new THREE.MeshStandardMaterial({ color: "#050505", roughness: 0.7 }),
      accent: new THREE.MeshPhysicalMaterial({ color: "#0d0d0e", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
      plug: new THREE.MeshPhysicalMaterial({ color: "#1b1b1d", roughness: 0.55, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
      plugMetal: frameMetal("#b9bbbf", 0.7),
    };
    // Materials are created once; colors are updated below every frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec]);

  // scene.environment ignores material.envMapIntensity (three ≥ r163); giving
  // each material the studio env map explicitly makes the per-material
  // reflection strengths below take effect.
  const env = useThree((st) => st.scene.environment);
  for (const m of Object.values(mat)) {
    const sm = m as THREE.MeshStandardMaterial;
    if ("envMapIntensity" in sm && sm.envMap !== env) {
      sm.envMap = env;
      sm.needsUpdate = true;
    }
  }
  mat.frame.color.set(frameColor);
  mat.back.color.set(bodyColor);
  mat.window.color.set(new THREE.Color(bodyColor).multiplyScalar(0.88));
  mat.plateau.color.set(bodyColor);
  (mat.ring as THREE.MeshPhysicalMaterial).color.set(spec.camera.ringFinish === "body" ? bodyColor : frameColor);
  const level = screen ? screen.level : 0.32 * screenGlow * 2.2;
  const tex = screen ? screen.texture : neutralWallpaper();
  if (mat.content.map !== tex) {
    mat.content.map = tex;
    mat.content.needsUpdate = true;
  }
  mat.content.color.setScalar(Math.max(level, 0));

  const backZ = -T / 2;
  const frontZ = T / 2;
  // Back coordinates (measured from the left edge as you look at the back) → model x.
  const bx = (x: number) => W / 2 - x;
  const by = (y: number) => H / 2 - y;

  const camera = spec.camera;
  let plateau: React.ReactNode = null;
  let island: React.ReactNode = null;
  let lensBase = backZ;

  if (camera.style === "plateau") {
    const p = camera.plateau;
    const pw = W - 2 * p.inset;
    const topR = Math.max(spec.cornerRadius - p.inset, 1);
    const shape = roundedRect(pw, p.height, { tl: topR, tr: topR, br: p.bottomRadius, bl: p.bottomRadius });
    const bevel = 0.55;
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(p.raise - bevel, 0.05),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 6,
      curveSegments: 48,
    });
    plateau = <mesh geometry={g} material={mat.plateau} position={[0, by(p.top + p.height / 2), backZ - 0.02]} rotation={[0, Math.PI, 0]} />;
    lensBase = backZ - p.raise;
  } else if (camera.island) {
    const isl = camera.island;
    const shape = roundedRect(isl.width, isl.height, isl.width / 2 - 0.01);
    const bevel = Math.min(isl.raise * 0.8, 0.3);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(isl.raise - bevel, 0.02),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 5,
      curveSegments: 64,
    });
    island = (
      <mesh
        geometry={g}
        material={mat.back}
        position={[bx(isl.x + isl.width / 2), by(isl.y + isl.height / 2), backZ - Z_EPS]}
        rotation={[0, Math.PI, 0]}
      />
    );
  }

  const onIsland = (l: Lens) =>
    camera.style === "rings" &&
    camera.island &&
    l.x > camera.island.x &&
    l.x < camera.island.x + camera.island.width &&
    l.y > camera.island.y &&
    l.y < camera.island.y + camera.island.height;

  const lenses = camera.lenses.map((l, i) => {
    const base =
      camera.style === "plateau"
        ? lensBase
        : backZ - Z_EPS - (onIsland(l) && camera.style === "rings" && camera.island ? camera.island.raise : 0);
    return <LensPart key={i} lens={l} x={bx(l.x)} y={by(l.y)} baseZ={base} mat={mat} />;
  });

  const btnOut = 0.45;

  return (
    <group {...group}>
      <mesh geometry={geo.body} material={mat.frame} />
      {/* Back */}
      <mesh geometry={geo.panel} material={mat.back} position={[0, 0, backZ - Z_EPS]} rotation={[0, Math.PI, 0]} />
      {spec.backWindow ? (
        <mesh
          geometry={flat(
            roundedRect(W - 2 * spec.backWindow.inset, H - spec.backWindow.top - spec.backWindow.bottom, spec.backWindow.radius)
          )}
          material={mat.window}
          position={[0, by(spec.backWindow.top + (H - spec.backWindow.top - spec.backWindow.bottom) / 2), backZ - Z_EPS * 2]}
          rotation={[0, Math.PI, 0]}
        />
      ) : null}
      {plateau}
      {island}
      {lenses}
      {/* Front: border, emissive content, cutouts, glass */}
      <mesh geometry={geo.panel} material={mat.border} position={[0, 0, frontZ + Z_EPS]} />
      <mesh geometry={geo.screen} material={mat.content} position={[0, 0, frontZ + Z_EPS * 2]} />
      {spec.frontCamera.style === "punch-hole" ? (
        <mesh position={[0, by(spec.frontCamera.y), frontZ + Z_EPS * 3]} material={mat.cutout}>
          <circleGeometry args={[spec.frontCamera.diameter / 2, 48]} />
        </mesh>
      ) : (
        <mesh
          geometry={flat(roundedRect(spec.frontCamera.width, spec.frontCamera.height, spec.frontCamera.height / 2 - 0.01))}
          position={[0, by(spec.frontCamera.y), frontZ + Z_EPS * 3]}
          material={mat.cutout}
        />
      )}
      <mesh geometry={geo.panel} material={mat.glass} position={[0, 0, frontZ + Z_EPS * 4]} renderOrder={2} />
      {/* Side buttons */}
      {spec.buttons.map((b, i) => {
        const sign = b.side === "right" ? 1 : -1;
        return (
          <mesh
            key={i}
            geometry={geo.buttons[i]}
            material={b.accent ? mat.accent : mat.frame}
            position={[sign * (W / 2 - 0.1), by(b.fromTop), 0]}
            rotation={[0, b.side === "right" ? 0 : Math.PI, 0]}
            scale={[btnOut / 0.55, 1, 1]}
          />
        );
      })}
      {/* Bottom: USB-C port and speaker holes */}
      <mesh position={[0, -H / 2 - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.port}>
        <shapeGeometry args={[roundedRect(8.4, Math.min(2.5, T * 0.32), Math.min(1.2, T * 0.16) - 0.01)]} />
      </mesh>
      {[1, 2, 3, 4, 5, 6].map((k) => (
        <mesh key={k} position={[8 + k * 1.9, -H / 2 - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.port}>
          <circleGeometry args={[0.45, 16]} />
        </mesh>
      ))}
      {spec.stylus ? <Stylus spec={spec} out={stylusOut} material={mat.back} tipMaterial={mat.frame} /> : null}
      {cable > 0.001 ? <Cable y={-H / 2} away={1 - cable} mat={mat} /> : null}
    </group>
  );
};

const LensPart: React.FC<{
  lens: Lens;
  x: number;
  y: number;
  baseZ: number;
  mat: Record<string, THREE.Material>;
}> = ({ lens, x, y, baseZ, mat }) => {
  const d = lens.diameter;
  const prot = lens.protrusion ?? (lens.kind === "lens" ? 1.6 : 0.3);
  const glassD = lens.glass ?? d * (lens.kind === "lens" ? 0.78 : 0.7);
  const geo = useMemo(() => lensRing(d, glassD, Math.max(prot, 0.12)), [d, glassD, prot]);
  if (lens.kind === "mic") {
    return (
      <mesh position={[x, y, baseZ - 0.02]} rotation={[0, Math.PI, 0]} material={mat.barrel}>
        <circleGeometry args={[d / 2, 24]} />
      </mesh>
    );
  }
  const r = glassD / 2;
  const topZ = baseZ - prot; // outer face of the ring (back faces -Z)
  if (lens.kind !== "lens") {
    return (
      <group position={[x, y, 0]}>
        <mesh geometry={geo} material={mat.ring} position={[0, 0, baseZ]} />
        <mesh position={[0, 0, topZ + Math.min(0.12, prot * 0.4)]} rotation={[0, Math.PI, 0]} material={lens.kind === "flash" ? mat.flash : mat.sensor}>
          <circleGeometry args={[r, 48]} />
        </mesh>
      </group>
    );
  }
  // Lens: black barrel, two stepped inner elements with thin metal rims,
  // coated front element, and a clear cover glass that only adds reflections.
  return (
    <group position={[x, y, 0]}>
      <mesh geometry={geo} material={mat.ring} position={[0, 0, baseZ]} />
      <mesh position={[0, 0, topZ + 0.9]} rotation={[0, Math.PI, 0]} material={mat.barrel}>
        <circleGeometry args={[r, 64]} />
      </mesh>
      <mesh position={[0, 0, topZ + 0.85]} rotation={[0, Math.PI, 0]} material={mat.elementRing}>
        <ringGeometry args={[r * 0.6, r * 0.66, 64]} />
      </mesh>
      <mesh position={[0, 0, topZ + 0.8]} rotation={[0, Math.PI, 0]} material={mat.element}>
        <circleGeometry args={[r * 0.6, 64]} />
      </mesh>
      <mesh position={[0, 0, topZ + 0.7]} rotation={[0, Math.PI, 0]} material={mat.elementRing}>
        <ringGeometry args={[r * 0.3, r * 0.34, 48]} />
      </mesh>
      <mesh position={[0, 0, topZ + 0.65]} rotation={[0, Math.PI, 0]} material={mat.element}>
        <circleGeometry args={[r * 0.3, 48]} />
      </mesh>
      {/* coating glint: the faint blue-violet reflection seen in product photos */}
      <mesh position={[r * 0.2, r * 0.22, topZ + 0.6]} rotation={[0, Math.PI, 0]} material={mat.glint}>
        <circleGeometry args={[r * 0.1, 32]} />
      </mesh>
      <mesh position={[0, 0, topZ + 0.25]} rotation={[0, Math.PI, 0]} material={mat.cover} renderOrder={2}>
        <circleGeometry args={[r + 0.05, 64]} />
      </mesh>
    </group>
  );
};

const Stylus: React.FC<{ spec: PhoneSpec; out: number; material: THREE.Material; tipMaterial: THREE.Material }> = ({
  spec,
  out,
  material,
  tipMaterial,
}) => {
  const st = spec.stylus!;
  const { width: W, height: H } = spec.dimensions;
  const x = -W / 2 + st.xFromLeftFront;
  // The pen's flat end sits flush with the bottom edge when stowed.
  const capY = -H / 2 - out;
  const rr = st.diameter / 2;
  return (
    <group position={[x, capY, -0.4]}>
      <mesh position={[0, 1.2, 0]} material={tipMaterial}>
        <cylinderGeometry args={[rr * 0.96, rr * 0.9, 2.4, 48]} />
      </mesh>
      <mesh position={[0, 2.4 + (st.length - 10) / 2, 0]} material={material}>
        <cylinderGeometry args={[rr, rr, st.length - 10, 48]} />
      </mesh>
      <mesh position={[0, 2.4 + st.length - 10 + 3.8, 0]} material={material}>
        <cylinderGeometry args={[0.35, rr, 7.6, 48]} />
      </mesh>
    </group>
  );
};

let cableFade: THREE.CanvasTexture | null = null;
/** Alpha ramp along the cable (tube u = 0 at the plug → 1 at the end). */
const cableFadeTexture = () => {
  if (cableFade) return cableFade;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 4;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.35, "#ffffff");
  grad.addColorStop(1, "#000000");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 4);
  cableFade = new THREE.CanvasTexture(c);
  return cableFade;
};

/**
 * USB-C cable: plug boot and a short length of cable that falls away into
 * the dark (alpha ramp), so it never reaches the text under the phones.
 * Entrance: slides up into the port while fading in; exit is the reverse.
 */
const Cable: React.FC<{ y: number; away: number; mat: Record<string, THREE.Material> }> = ({ y, away, mat }) => {
  const parts = useMemo(() => {
    const boot = new THREE.ExtrudeGeometry(roundedRect(10.5, 18, 2.6), {
      depth: 4.6,
      bevelEnabled: true,
      bevelThickness: 0.6,
      bevelSize: 0.6,
      bevelSegments: 5,
      curveSegments: 24,
    });
    boot.translate(0, 0, -2.3);
    boot.computeVertexNormals();
    const curve = new THREE.LineCurve3(new THREE.Vector3(0, -19, 0), new THREE.Vector3(0, -64, 0));
    const tube = new THREE.TubeGeometry(curve, 24, 1.75, 20, false);
    const plug = (mat.plug as THREE.MeshPhysicalMaterial).clone();
    plug.transparent = true;
    const metal = (mat.plugMetal as THREE.MeshPhysicalMaterial).clone();
    metal.transparent = true;
    const wire = (mat.plug as THREE.MeshPhysicalMaterial).clone();
    wire.transparent = true;
    wire.alphaMap = cableFadeTexture();
    wire.depthWrite = false;
    return { boot, tube, plug, metal, wire };
  }, [mat]);
  const opacity = Math.min(1, (1 - away) * 1.6);
  parts.plug.opacity = opacity;
  parts.metal.opacity = opacity;
  parts.wire.opacity = opacity;
  parts.plug.depthWrite = opacity > 0.99;
  const offset = away * 16;
  return (
    <group position={[0, y - 0.3 - offset, 0]}>
      {/* metal shell, mostly inside the port when plugged in */}
      <mesh position={[0, 3, 0]} material={parts.metal}>
        <boxGeometry args={[8.2, 6.4, 2.4]} />
      </mesh>
      <mesh geometry={parts.boot} position={[0, -9.6, 0]} material={parts.plug} />
      <mesh geometry={parts.tube} material={parts.wire} />
    </group>
  );
};
