import { sec } from "../../theme";

/**
 * Every beat of the video in order. A beat's text enters at `start` and is
 * fully gone at `end`; the next beat starts entering at that same frame,
 * so outgoing elements never overlap incoming ones.
 */
const plan: [id: string, seconds: number][] = [
  ["hook", 3.0],
  ["design.colors", 2.2],
  ["design.size", 1.6],
  ["design.thickness", 1.6],
  ["design.weight", 1.6],
  ["design.frame", 1.6],
  ["display.size", 1.6],
  ["display.resolution", 1.6],
  ["display.brightness", 2.8],
  ["display.refresh", 1.6],
  ["perf.chip", 1.6],
  ["perf.ram", 1.6],
  ["camera.main", 1.7],
  ["camera.zoom", 1.7],
  ["camera.key", 1.7],
  ["battery.playback", 1.7],
  // Wired charging animation; the wireless watts are shown as labels here.
  ["battery.charging", 3.6],
  ["extras.pen", 1.6],
  ["extras.privacy", 1.6],
  ["extras.video", 1.6],
  ["extras.sim", 1.6],
  ["price", 5.0],
  ["who.samsung", 1.6],
  ["who.iphone", 1.6],
  ["outro", 2.0],
  // Last 0.4 s: the hook's first moments, so the last frame flows into frame 0.
  ["loop", 0.4],
];

export type Beat = { id: string; start: number; end: number; dur: number };

export const beats: Record<string, Beat> = {};
let cursor = 0;
for (const [id, seconds] of plan) {
  const dur = sec(seconds);
  beats[id] = { id, start: cursor, end: cursor + dur, dur };
  cursor += dur;
}

export const durationInFrames = cursor;

/** The loop pre-roll length: the hook's camera move starts this many frames before frame 0. */
export const preroll = beats.loop.dur;

export const b = (id: string) => {
  const x = beats[id];
  if (!x) throw new Error(`Unknown beat ${id}`);
  return x;
};
