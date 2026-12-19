import React from "react";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { useCurrentFrame } from "remotion";
import { MOTION_BLUR } from "../theme";

/** [start, end] in absolute frames, optionally with its own sample count. */
export type FrameWindow = readonly [start: number, end: number, samples?: number];

/**
 * Applies @remotion/motion-blur only while something moves fast (transitions,
 * winner zoom). Outside those windows samples = 1, which renders the
 * children exactly once – so 3D scenes are not re-rendered needlessly.
 * The primary sample stays mounted either way, so nothing remounts.
 */
export const MotionBlurWindows: React.FC<{
  children: React.ReactNode;
  windows: FrameWindow[];
  samples?: number;
  shutterAngle?: number;
}> = ({ children, windows, samples = MOTION_BLUR.samples, shutterAngle = MOTION_BLUR.shutterAngle }) => {
  const frame = useCurrentFrame();
  const active = windows.find(([s, e]) => frame >= s && frame <= e);
  return (
    <CameraMotionBlur samples={active ? (active[2] ?? samples) : 1} shutterAngle={shutterAngle}>
      {children}
    </CameraMotionBlur>
  );
};
