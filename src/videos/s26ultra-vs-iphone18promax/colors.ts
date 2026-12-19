import * as THREE from "three";
import { progress } from "../../lib/motion";
import { b } from "./timeline";
import { finish, iphone18ProMax, s26Ultra } from "./phones";

/**
 * Finishes shown during the "colors" beat. Each phone shows the same number
 * of finishes for the same time and ends on its hero color, which it keeps
 * for the rest of the video (so the last frame matches the first).
 */
export const colorCycle = {
  s: ["Cobalt Violet", "Sky Blue", "Silver Shadow", "Cobalt Violet"],
  i: ["Burgundy", "Glacier", "Silver", "Burgundy"],
};

/** Frames at which the finish changes (crossfade midpoints). */
export const colorSwitches = () => {
  const c = b("design.colors");
  const step = (c.dur - 24) / colorCycle.s.length;
  return [1, 2, 3].map((k) => c.start + 12 + Math.round(step * k));
};

const SWITCH = 22;

const mix = (a: string, bb: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(bb), t).getHexString();

const resolve = (spec: typeof s26Ultra, names: string[], frame: number) => {
  const sw = colorSwitches();
  let body = finish(spec, names[0]).body;
  let frameC = finish(spec, names[0]).frame;
  sw.forEach((at, k) => {
    const t = progress(frame, at - SWITCH / 2, SWITCH);
    const next = finish(spec, names[k + 1]);
    body = mix(body, next.body, t);
    frameC = mix(frameC, next.frame, t);
  });
  return { body, frame: frameC };
};

/** Index of the finish currently shown (for the on-screen color name). */
export const activeFinish = (frame: number) => {
  const sw = colorSwitches();
  return sw.filter((at) => frame >= at).length;
};

export const phoneColors = (frame: number) => ({
  s: resolve(s26Ultra, colorCycle.s, frame),
  i: resolve(iphone18ProMax, colorCycle.i, frame),
});

/** 0..1: how much a finish is the one currently shown (eased across switches). */
export const finishWeight = (frame: number, cycle: string[], name: string) => {
  const sw = colorSwitches();
  // weight of each cycle step
  const w = cycle.map(() => 0);
  w[0] = 1;
  sw.forEach((at, k) => {
    const t = progress(frame, at - SWITCH / 2, SWITCH);
    for (let j = 0; j <= k; j++) w[j] *= 1 - t;
    w[k + 1] = t;
  });
  return cycle.reduce((acc, n, i) => (n === name ? Math.max(acc, w[i]) : acc), 0);
};
