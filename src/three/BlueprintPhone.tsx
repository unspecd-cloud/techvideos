import React, { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import type { BlueprintLens as Lens, PhoneBlueprint as PhoneSpec } from "./types";
import {
  continuousRectShape as continuousRect,
  cornerRectShape as roundedRect,
  flatShapeGeometry as flat,
  lensRingGeometry as lensRing,
  outlineSlabGeometry as roundedSlab,
} from "./geometry";
import {
  bpAnodized as anodized,
  bpBlackBorder as blackBorder,
  bpCoverGlass as coverGlass,
  bpFlashLens as flashLens,
  bpFrameMetal as frameMetal,
  bpGlossGlass as glossGlass,
  bpLensGlass as lensGlass,
  bpLensInterior as lensInterior,
  bpMatteGlass as matteGlass,
  bpNeutralWallpaper as neutralWallpaper,
  bpScreenGlass as screenGlass,
} from "./materials";

export type BlueprintPhoneProps = {
  spec: PhoneSpec;
  /** Body / back color (already resolved, may be mid-crossfade). */
  bodyColor: string;
  frameColor: string;
  /** Display brightness multiplier, 1 = normal. */
  screenGlow?: number;
  /** How far the stylus is pulled out, mm. */
  stylusOut?: number;
} & ThreeElements["group"];

const Z_EPS = 0.03;

/**
 * Procedural phone, built from the PhoneSpec only: proportions, corners,
 * edge rounding, frame material, camera layout. No logos, no images.
 * Front (display) faces +Z, back faces -Z, up is +Y.
 */
export const BlueprintPhone: React.FC<BlueprintPhoneProps> = ({
  spec,
  bodyColor,
  frameColor,
  screenGlow = 1,
  stylusOut = 0,
  ...group
}) => {
  const { width: W, height: H, thickness: T } = spec.dimensions;
  const outline = spec.back === "anodized-aluminum" ? continuousRect : roundedRect;

  const geo = useMemo(() => {
    const body = roundedSlab(outline as never, W, H, T, spec.cornerRadius, spec.edgeRadius, 7);
    const inset = spec.edgeRadius + 0.25;
    const backPanel = flat(outline(W - 2 * inset, H - 2 * inset, spec.cornerRadius - inset));
    const frontBorder = flat(outline(W - 2 * inset, H - 2 * inset, spec.cornerRadius - inset));
    const sIn = inset + spec.bezel;
    const screen = flat(outline(W - 2 * sIn, H - 2 * sIn, Math.max(spec.cornerRadius - sIn, 1)));
    return { body, backPanel, frontBorder, screen };
  }, [spec, W, H, T, outline]);

  const mat = useMemo(() => {
    const metal =
      spec.frameMaterial === "aluminum" && spec.back === "anodized-aluminum"
        ? anodized(frameColor)
        : frameMetal(frameColor, spec.framePolish);
    return {
      frame: metal,
      back: spec.back === "matte-glass" ? matteGlass(bodyColor) : anodized(bodyColor),
      window: glossGlass(bodyColor),
      plateau: anodized(bodyColor),
      island: glossGlass(bodyColor),
      ring: frameMetal(frameColor, 0.85),
      lens: lensGlass(),
      element: lensGlass(),
      cover: coverGlass(),
      aperture: new THREE.MeshStandardMaterial({ color: "#16171a", metalness: 0.9, roughness: 0.35 }),
      interior: lensInterior(),
      flash: flashLens(),
      border: blackBorder(),
      screen: screenGlass(neutralWallpaper()),
      port: new THREE.MeshStandardMaterial({ color: "#050505", roughness: 0.7 }),
    };
    // Materials are created once; colors are updated below every frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec]);

  mat.frame.color.set(frameColor);
  mat.ring.color.set(frameColor);
  mat.back.color.set(bodyColor);
  mat.window.color.set(new THREE.Color(bodyColor).multiplyScalar(0.97));
  mat.plateau.color.set(bodyColor);
  mat.island.color.set(new THREE.Color(bodyColor).multiplyScalar(0.85));
  mat.screen.emissiveIntensity = 0.32 * screenGlow;

  const backZ = -T / 2;
  const frontZ = T / 2;
  // Back coordinates (measured from the left edge as you look at the back) → model x.
  const bx = (x: number) => W / 2 - x;
  const by = (y: number) => H / 2 - y;

  const camera = spec.camera;
  let lensBaseZ = backZ;
  let plateau: React.ReactNode = null;
  let island: React.ReactNode = null;

  if (camera.style === "plateau") {
    const p = camera.plateau;
    const pw = W - 2 * p.inset;
    const topR = Math.max(spec.cornerRadius - p.inset, 1);
    const shape = roundedRect(pw, p.height, { tl: topR, tr: topR, br: p.bottomRadius, bl: p.bottomRadius });
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(p.raise - 0.8, 0.05),
      bevelEnabled: true,
      bevelThickness: 0.4,
      bevelSize: 0.6,
      bevelSegments: 5,
      curveSegments: 40,
    });
    plateau = (
      <mesh geometry={g} material={mat.plateau} position={[0, by(p.top + p.height / 2), backZ - 0.3]} rotation={[0, Math.PI, 0]} />
    );
    lensBaseZ = backZ - p.raise;
  } else if (camera.island) {
    const isl = camera.island;
    const shape = roundedRect(isl.width, isl.height, isl.width / 2 - 0.01);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(isl.raise - 0.6, 0.05),
      bevelEnabled: true,
      bevelThickness: 0.3,
      bevelSize: 0.4,
      bevelSegments: 5,
      curveSegments: 40,
    });
    island = (
      <mesh
        geometry={g}
        material={mat.island}
        position={[bx(isl.x + isl.width / 2), by(isl.y + isl.height / 2), backZ - 0.25]}
        rotation={[0, Math.PI, 0]}
      />
    );
  }

  const islandRaise = camera.style === "rings" && camera.island ? camera.island.raise : 0;
  const onIsland = (l: Lens) =>
    camera.style === "rings" &&
    camera.island &&
    l.x > camera.island.x &&
    l.x < camera.island.x + camera.island.width &&
    l.y > camera.island.y &&
    l.y < camera.island.y + camera.island.height;

  const lenses = camera.lenses.map((l, i) => {
    const base = camera.style === "plateau" ? lensBaseZ : backZ - (onIsland(l) ? islandRaise : 0);
    return <LensPart key={i} lens={l} x={bx(l.x)} y={by(l.y)} baseZ={base} mat={mat} />;
  });

  // Side buttons: right side seen from the front = +X.
  const btn = (x: number, y: number, len: number, key: string, m: THREE.Material = mat.frame) => (
    <mesh key={key} position={[x, y, 0]} material={m}>
      <boxGeometry args={[1.2, len, Math.min(T * 0.45, 3.2)]} />
    </mesh>
  );

  return (
    <group {...group}>
      <mesh geometry={geo.body} material={mat.frame} />
      {/* Back */}
      {spec.back === "matte-glass" ? (
        <mesh geometry={geo.backPanel} material={mat.back} position={[0, 0, backZ - Z_EPS]} rotation={[0, Math.PI, 0]} />
      ) : (
        <mesh geometry={geo.backPanel} material={mat.back} position={[0, 0, backZ - Z_EPS]} rotation={[0, Math.PI, 0]} />
      )}
      {spec.backWindow ? (
        <mesh
          geometry={flat(
            roundedRect(
              W - 2 * spec.backWindow.inset,
              H - spec.backWindow.top - spec.backWindow.bottom,
              spec.backWindow.radius
            )
          )}
          material={mat.window}
          position={[0, by(spec.backWindow.top + (H - spec.backWindow.top - spec.backWindow.bottom) / 2), backZ - Z_EPS * 2]}
          rotation={[0, Math.PI, 0]}
        />
      ) : null}
      {plateau}
      {island}
      {lenses}
      {/* Front */}
      <mesh geometry={geo.frontBorder} material={mat.border} position={[0, 0, frontZ + Z_EPS]} />
      <mesh geometry={geo.screen} material={mat.screen} position={[0, 0, frontZ + Z_EPS * 2]} />
      {spec.frontCamera.style === "punch-hole" ? (
        <mesh position={[0, by(spec.frontCamera.y), frontZ + Z_EPS * 3]} material={mat.border}>
          <circleGeometry args={[spec.frontCamera.diameter / 2, 40]} />
        </mesh>
      ) : (
        <mesh
          geometry={flat(roundedRect(spec.frontCamera.width, spec.frontCamera.height, spec.frontCamera.height / 2 - 0.01))}
          position={[0, by(spec.frontCamera.y), frontZ + Z_EPS * 3]}
          material={mat.border}
        />
      )}
      {/* Buttons */}
      {spec.back === "matte-glass" ? (
        <>
          {btn(W / 2 + 0.35, H / 2 - 38, 20, "vol")}
          {btn(W / 2 + 0.35, H / 2 - 62, 11, "pwr")}
        </>
      ) : (
        <>
          {btn(-W / 2 - 0.35, H / 2 - 30, 7, "act")}
          {btn(-W / 2 - 0.35, H / 2 - 44, 10, "vu")}
          {btn(-W / 2 - 0.35, H / 2 - 57, 10, "vd")}
          {btn(W / 2 + 0.35, H / 2 - 50, 16, "side")}
          {btn(W / 2 + 0.3, -H / 2 + 52, 13, "cc", mat.window)}
        </>
      )}
      {/* USB-C port */}
      <mesh position={[0, -H / 2 - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.port}>
        <planeGeometry args={[8.6, Math.min(2.6, T * 0.35)]} />
      </mesh>
      {spec.stylus ? (
        <Stylus spec={spec} out={stylusOut} material={mat.back} tipMaterial={mat.frame} />
      ) : null}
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
  const geo = useMemo(() => lensRing(d, d * (lens.kind === "lens" ? 0.8 : 0.72), prot), [d, prot, lens.kind]);
  const topZ = baseZ - prot;
  if (lens.kind === "mic") {
    return (
      <mesh position={[x, y, baseZ - 0.02]} rotation={[0, Math.PI, 0]} material={mat.interior}>
        <circleGeometry args={[d / 2, 24]} />
      </mesh>
    );
  }
  const inner = (d * (lens.kind === "lens" ? 0.8 : 0.72)) / 2;
  return (
    <group position={[x, y, 0]}>
      <mesh geometry={geo} material={mat.ring} position={[0, 0, baseZ]} />
      {lens.kind === "lens" ? (
        <>
          {/* deep black barrel */}
          <mesh position={[0, 0, topZ + 0.6]} rotation={[0, Math.PI, 0]} material={mat.interior}>
            <circleGeometry args={[inner, 48]} />
          </mesh>
          {/* inner element: dark, slightly blue, with coating sheen */}
          <mesh position={[0, 0, topZ + 0.5]} rotation={[0, Math.PI, 0]} material={mat.element}>
            <circleGeometry args={[inner * 0.58, 48]} />
          </mesh>
          <mesh position={[0, 0, topZ + 0.45]} rotation={[0, Math.PI, 0]} material={mat.aperture}>
            <ringGeometry args={[inner * 0.58, inner * 0.68, 48]} />
          </mesh>
          {/* sapphire cover glass */}
          <mesh position={[0, 0, topZ + 0.15]} rotation={[0, Math.PI, 0]} material={mat.cover}>
            <circleGeometry args={[inner, 48]} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0, topZ + 0.1]} rotation={[0, Math.PI, 0]} material={lens.kind === "flash" ? mat.flash : mat.interior}>
          <circleGeometry args={[inner, 40]} />
        </mesh>
      )}
    </group>
  );
};

const Stylus: React.FC<{ spec: PhoneSpec; out: number; material: THREE.Material; tipMaterial: THREE.Material }> = ({
  spec,
  out,
  material,
  tipMaterial,
}) => {
  const s = spec.stylus!;
  const { width: W, height: H } = spec.dimensions;
  const x = -W / 2 + s.xFromLeftFront;
  // The pen's top cap sits flush with the bottom edge when stowed.
  const capY = -H / 2 - out;
  return (
    <group position={[x, capY, -0.4]}>
      {/* cap, visible flush in the bottom edge */}
      <mesh position={[0, 0.9, 0]} material={tipMaterial}>
        <cylinderGeometry args={[s.diameter / 2, s.diameter / 2, 1.8, 40]} />
      </mesh>
      {/* body: inside the phone while stowed */}
      <mesh position={[0, 1.8 + (s.length - 8) / 2, 0]} material={material}>
        <cylinderGeometry args={[s.diameter / 2, s.diameter / 2, s.length - 8, 40]} />
      </mesh>
      {/* tip */}
      <mesh position={[0, 1.8 + s.length - 8 + 3, 0]} material={material}>
        <cylinderGeometry args={[0.5, s.diameter / 2, 6, 40]} />
      </mesh>
    </group>
  );
};
