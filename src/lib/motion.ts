import { interpolate, spring } from "remotion";
import { EASE, KEYNOTE, KEYNOTE_EASE, SPRING, VIDEO, sec } from "../theme";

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

/* ------------------------------------------------------------------ */
/* Keynote entrance / exit (one curve, one pattern)                    */
/* ------------------------------------------------------------------ */

const clampBoth = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 → 1 over [from, from + duration] frames with KEYNOTE_EASE. */
export const progress = (frame: number, from: number, duration: number): number =>
  duration <= 0
    ? frame >= from
      ? 1
      : 0
    : interpolate(frame, [from, from + duration], [0, 1], { ...clampBoth, easing: KEYNOTE_EASE });

export type Presence = { opacity: number; offset: number };

/**
 * The one entrance/exit pattern for 2D elements in keynote videos: fade in
 * while rising KEYNOTE.rise px into place; fade out while sinking back the
 * same way. `out` is the frame at which the element is fully gone.
 */
export const presence = (
  frame: number,
  inAt: number,
  out: number = Infinity,
  opts: { travel?: number; enter?: number; exit?: number } = {},
): Presence => {
  const travel = opts.travel ?? KEYNOTE.rise;
  const enter = opts.enter ?? sec(KEYNOTE.enter);
  const exit = opts.exit ?? sec(KEYNOTE.exit);
  const pin = progress(frame, inAt, enter);
  const pout = out === Infinity ? 0 : progress(frame, out - exit, exit);
  return { opacity: Math.min(pin, 1 - pout), offset: (1 - pin) * travel + pout * travel * 0.5 };
};
