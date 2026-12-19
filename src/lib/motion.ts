import { interpolate, spring } from "remotion";
import { EASE, SPRING, VIDEO } from "../theme";

type SpringName = keyof typeof SPRING;

/** spring() preset from the theme, starting at `delay` frames. */
export const springAt = (
  frame: number,
  delay = 0,
  preset: SpringName = "snappy",
  durationInFrames?: number,
): number =>
  spring({
    frame: frame - delay,
    fps: VIDEO.fps,
    config: SPRING[preset],
    durationInFrames,
  });

/** Eased 0→1 progress between two frames using a theme bezier. */
export const easeBetween = (
  frame: number,
  start: number,
  end: number,
  easing: (t: number) => number = EASE.out,
): number =>
  interpolate(frame, [start, end], [0, 1], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/**
 * Ambient oscillation (sine) – used for idle motion so nothing ever moves at a
 * constant, linear speed. `period` in seconds.
 */
export const drift = (frame: number, periodSeconds: number, amplitude: number, phase = 0): number =>
  Math.sin((frame / VIDEO.fps / periodSeconds) * Math.PI * 2 + phase) * amplitude;
