import { Easing, interpolate } from "remotion";
import data from "../../../data/s26ultra-vs-iphone18promax.json";
import { progress } from "../../lib/motion";
import { COLORS, KEYNOTE, KEYNOTE_EASE } from "../../theme";
import type { ScreenSurface } from "../../three/screen";
import { drawCover } from "../../three/screen";
import { b } from "./timeline";

/**
 * Everything the two phone screens do over time, in one place, so the 3D
 * screens and the 2D numbers (<CountUp>) read the exact same curves.
 */

export type Side = "s" | "i";

/* ------------------------------------------------------------------ */
/* Brightness (display.brightness)                                      */
/* ------------------------------------------------------------------ */

/** Official peak values (nits). */
export const PEAK_NITS: Record<Side, number> = {
  s: data.phones.galaxy_s26_ultra.display.peak_brightness_nits.value,
  i: data.phones.iphone_18_pro_max.display.brightness_nits.value.outdoor_peak,
};
const MAX_NITS = Math.max(PEAK_NITS.s, PEAK_NITS.i);

/** Screen level outside the brightness beat, the dim start, and the level at MAX_NITS. */
export const LEVEL = { normal: 0.9, dim: 0.16, max: 2.5 };

const br = () => b("display.brightness");
/**
 * Both screens rise at the same pace (nits per frame). The brighter one keeps
 * rising for longer, so the difference is visible, not just readable.
 */
const RAMP_FULL = 100; // frames from 0 to MAX_NITS
export const brightnessRamp = (side: Side) => ({
  at: br().start + 22,
  duration: Math.round((RAMP_FULL * PEAK_NITS[side]) / MAX_NITS),
});

/** Nits shown at a frame: the same interpolate() call <CountUp> makes. */
export const nitsAt = (frame: number, side: Side) => {
  const r = brightnessRamp(side);
  return interpolate(frame, [r.at, r.at + r.duration], [0, PEAK_NITS[side]], {
    easing: KEYNOTE_EASE,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

/** Screen level (emissive multiplier) at a frame. */
export const screenLevel = (frame: number, side: Side) => {
  const beat = br();
  const inBeat = progress(frame, beat.start, 18) - progress(frame, beat.end - 26, 26);
  const fromNits = LEVEL.dim + (nitsAt(frame, side) / MAX_NITS) * (LEVEL.max - LEVEL.dim);
  return LEVEL.normal + (fromNits - LEVEL.normal) * inBeat;
};

/* ------------------------------------------------------------------ */
/* Charging (battery.charging)                                          */
/* ------------------------------------------------------------------ */

/** Official claims: percent reached after minutes (wired, fastest adapter). */
export const CHARGE_CLAIM: Record<Side, { pct: number; min: number }> = {
  s: { pct: 75, min: 30 }, // samsung.com: "up to 75% in around 30 min" (60 W)
  i: { pct: 50, min: 15 }, // apple.com: "up to 50% in around 15 min" (60W-capable adapter)
};

/** One shared time scale for both phones: frames of video per minute of charging. */
export const FRAMES_PER_MIN = 3.5;

const cb = () => b("battery.charging");
export const CABLE = {
  inAt: () => cb().start + 12,
  inDur: 36,
  outAt: () => cb().end - 46,
  outDur: 28,
};
/** Charging starts once the cables are in. */
export const chargeStart = () => cb().start + 54;

export const chargeRamp = (side: Side) => ({
  at: chargeStart(),
  duration: Math.round(CHARGE_CLAIM[side].min * FRAMES_PER_MIN),
});

/** Percent shown at a frame. Linear: the average rate the official claim implies. */
export const chargePctAt = (frame: number, side: Side) => {
  const r = chargeRamp(side);
  return interpolate(frame, [r.at, r.at + r.duration], [0, CHARGE_CLAIM[side].pct], {
    easing: Easing.linear,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

/** Elapsed charging minutes (same clock for both). */
export const chargeMinutesAt = (frame: number) => {
  const longest = Math.max(CHARGE_CLAIM.s.min, CHARGE_CLAIM.i.min);
  return Math.min(Math.max((frame - chargeStart()) / FRAMES_PER_MIN, 0), longest);
};

/** Cable plug-in amount 0..1. */
export const cableAt = (frame: number) =>
  progress(frame, CABLE.inAt(), CABLE.inDur) - progress(frame, CABLE.outAt(), CABLE.outDur);

/** How much of the charging UI is on screen (crossfade with the wallpaper). */
export const chargeUiMix = (frame: number) => progress(frame, cb().start, 20) - progress(frame, cb().end - 24, 22);

/* ------------------------------------------------------------------ */
/* Drawing                                                              */
/* ------------------------------------------------------------------ */

/**
 * Channel-style charging screen: dark background, large percentage, thin
 * accent ring. Deliberately not the iOS or One UI design.
 */
export const drawCharging = (s: ScreenSurface, pct: number, alpha: number) => {
  const { ctx, w, h } = s;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.43;
  const r = w * 0.31;
  ctx.lineWidth = w * 0.014;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1f1f22";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  if (pct > 0.05) {
    ctx.strokeStyle = KEYNOTE.colors.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
    ctx.stroke();
  }
  const num = `${Math.round(pct)}`;
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 ${Math.round(w * 0.2)}px Inter`;
  const nw = ctx.measureText(num).width;
  ctx.font = `600 ${Math.round(w * 0.075)}px Inter`;
  const pw = ctx.measureText("%").width;
  const x0 = cx - (nw + pw + w * 0.01) / 2;
  ctx.font = `700 ${Math.round(w * 0.2)}px Inter`;
  ctx.textAlign = "left";
  ctx.fillText(num, x0, cy + w * 0.07);
  ctx.fillStyle = KEYNOTE.colors.grey;
  ctx.font = `600 ${Math.round(w * 0.075)}px Inter`;
  ctx.fillText("%", x0 + nw + w * 0.01, cy + w * 0.07);
  ctx.restore();
};

/** Redraw one phone's screen for this frame. */
export const drawScreen = (s: ScreenSurface, wallpaper: HTMLImageElement | null, frame: number, side: Side) => {
  s.ctx.fillStyle = "#000";
  s.ctx.fillRect(0, 0, s.w, s.h);
  if (wallpaper) drawCover(s, wallpaper);
  const mix = chargeUiMix(frame);
  if (mix > 0.001) drawCharging(s, chargePctAt(frame, side), mix);
  s.texture.needsUpdate = true;
};
