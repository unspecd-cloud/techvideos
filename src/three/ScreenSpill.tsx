import React, { useMemo } from "react";
import * as THREE from "three";

let spillTex: THREE.CanvasTexture | null = null;
const spillTexture = () => {
  if (spillTex) return spillTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const rad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  rad.addColorStop(0, "rgba(255,255,255,1)");
  rad.addColorStop(0.4, "rgba(255,255,255,0.45)");
  rad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 256, 256);
  spillTex = new THREE.CanvasTexture(c);
  return spillTex;
};

/**
 * Light a screen throws onto the floor in front of it: a soft, wide pool,
 * tinted by what the screen shows and scaled by its brightness. It follows
 * the phone's rotation, so it only falls where the screen actually faces.
 * All lengths in world units.
 */
export const ScreenSpill: React.FC<{
  x: number;
  z: number;
  floorY: number;
  /** Phone rotation around Y (0 = screen faces +Z). */
  rotationY: number;
  /** Screen level (BlueprintPhone `screen.level`). */
  level: number;
  /** How high the phone's bottom edge is above the floor, in mm (fades the pool). */
  liftMm: number;
  color: THREE.Color;
  /** Pool size (world units). */
  width: number;
  depth: number;
}> = ({ x, z, floorY, rotationY, level, liftMm, color, width, depth }) => {
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: spillTexture(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      }),
    []
  );
  // Only the part of the level above normal really "throws" light; keep the
  // normal state barely visible so it does not read as a glow effect.
  // Facing: rotate the pool with the phone and push it in front of the screen.
  const fx = Math.sin(rotationY);
  const fz = Math.cos(rotationY);
  // A screen turned away from the camera lights the floor behind the phone,
  // which the camera cannot see: fade the pool with the facing.
  const facing = Math.max(fz, 0);
  const strength = Math.max(level, 0) ** 1.6 * 0.085 * facing * (1 / (1 + Math.max(liftMm, 0) / 40));
  if (strength < 0.002) return null;
  mat.color.copy(color).multiplyScalar(strength);
  const off = depth * 0.42;
  return (
    <mesh
      material={mat}
      position={[x + fx * off, floorY + 0.003, z + fz * off]}
      rotation={[-Math.PI / 2, 0, rotationY]}
      scale={[width, depth, 1]}
      renderOrder={1}
    >
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
};
