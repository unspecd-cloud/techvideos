import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { AMBIENT, VIDEO } from "../theme";
import { drift } from "../lib/motion";
import { Studio } from "./Studio";

export type CameraPose = { position: [number, number, number]; target: [number, number, number]; fov?: number };

const CameraRig: React.FC<{
  distance: number;
  height: number;
  lookY: number;
  push: number;
  pose?: CameraPose;
  viewOffsetX: number;
  width: number;
  height2: number;
}> = ({ distance, height, lookY, push, pose, viewOffsetX, width, height2 }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const x = pose ? pose.position[0] : drift(frame, AMBIENT.cameraDriftPeriod, AMBIENT.cameraDrift);
  const y = pose ? pose.position[1] : height + drift(frame, AMBIENT.cameraDriftPeriod * 1.4, AMBIENT.cameraDrift * 0.5, 1.2);
  const z = pose ? pose.position[2] : distance - push;
  const [tx, ty, tz] = pose ? pose.target : [0, lookY, 0];
  const fov = pose?.fov;
  useLayoutEffect(() => {
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
    if (fov) camera.fov = fov;
    if (viewOffsetX !== 0) camera.setViewOffset(width, height2, viewOffsetX, 0, width, height2);
    camera.updateProjectionMatrix();
  }, [camera, x, y, z, tx, ty, tz, fov, viewOffsetX, width, height2]);
  return null;
};

/**
 * A transparent 3D viewport with studio lighting and a slowly drifting
 * camera. Sits on top of the animated background.
 */
export const DeviceStage: React.FC<{
  children: React.ReactNode;
  top?: number;
  height?: number;
  fov?: number;
  distance?: number;
  cameraHeight?: number;
  lookY?: number;
  /** Dolly in (world units), e.g. for reveals. */
  push?: number;
  floorY?: number;
  style?: React.CSSProperties;
  /** Explicit camera (keyframed by the caller). Disables the built-in drift. */
  pose?: CameraPose;
  /** Shift the image horizontally (px) without changing perspective – e.g. to centre on the safe zone. */
  viewOffsetX?: number;
  tone?: "brand" | "neutral";
  floorPool?: boolean;
}> = ({
  children,
  top = 0,
  height = VIDEO.height,
  fov = 28,
  distance = 7.5,
  cameraHeight = 0.35,
  lookY = 0,
  push = 0,
  floorY,
  style,
  pose,
  viewOffsetX = 0,
  tone,
  floorPool,
}) => (
  <div style={{ position: "absolute", left: 0, top, width: VIDEO.width, height, ...style }}>
    <ThreeCanvas
      width={VIDEO.width}
      height={height}
      shadows="soft"
      dpr={1}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      camera={{ fov, near: 0.1, far: 100, position: [0, cameraHeight, distance] }}
    >
      <CameraRig
        distance={distance}
        height={cameraHeight}
        lookY={lookY}
        push={push}
        pose={pose}
        viewOffsetX={viewOffsetX}
        width={VIDEO.width}
        height2={height}
      />
      <Studio floorY={floorY} tone={tone} floorPool={floorPool} />
      {children}
    </ThreeCanvas>
  </div>
);
