/**
 * Timeline for "iphone-16-17-18-pro" (seconds).
 *
 * Beats run back to back: an outgoing beat finishes its exit exactly when the
 * next one starts its entrance, so nothing overlaps. The video loops: the last
 * beat ("loop") brings camera, phones and hook text back to frame 0.
 */
import { KEYNOTE_EASE, VIDEO } from "../../theme";

const durations = {
  hookA: 1.5,
  hookB: 1.5,
  names: 1.9,
  weight: 1.9,
  thickness: 1.9,
  frame: 1.9,
  chipClose: 2.2,
  chips: 2.0,
  gpu: 1.9,
  cam16: 2.2,
  cam17: 2.2,
  cam18: 2.3,
  battery: 3.0,
  size: 1.8,
  brightness: 2.0,
  refresh: 1.8,
  price: 3.4,
  jump1: 2.0,
  jump2: 2.0,
  up16: 2.0,
  up17: 2.0,
  question: 1.1,
  follow: 1.1,
  loop: 1.4,
} as const;

export type BeatName = keyof typeof durations;

export const BEATS = (() => {
  const out = {} as Record<BeatName, { from: number; to: number }>;
  let t = 0;
  for (const k of Object.keys(durations) as BeatName[]) {
    out[k] = { from: t, to: t + durations[k] };
    t += durations[k];
  }
  return out;
})();

/** Loop length (s). */
export const TOTAL = BEATS.loop.to;
export const DURATION_IN_FRAMES = Math.round(TOTAL * VIDEO.fps);

/* ------------------------------------------------------------------ */
/* Keyframes (wrap around the loop point)                              */
/* ------------------------------------------------------------------ */

export type Key<T> = { t: number; v: T };

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const lerpVec = (a: readonly number[], b: readonly number[], u: number) => a.map((x, i) => lerp(x, b[i], u));

/**
 * Evaluate keys at time t with the keynote easing between neighbours.
 * Keys must be sorted, start at time `start` and end at `start + TOTAL`
 * (same value) so that the end of the video flows into frame 0.
 */
export const evalKeys = <T>(keys: Key<T>[], t: number, mix: (a: T, b: T, u: number) => T): T => {
  const start = keys[0].t;
  let tt = t;
  while (tt < start) tt += TOTAL;
  while (tt > start + TOTAL) tt -= TOTAL;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (tt >= a.t && tt <= b.t) {
      const u = b.t === a.t ? 1 : KEYNOTE_EASE((tt - a.t) / (b.t - a.t));
      return mix(a.v, b.v, u);
    }
  }
  return keys[keys.length - 1].v;
};
