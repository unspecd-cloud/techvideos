/**
 * Design tokens for this video. Calm keynote style: one easing curve, one accent,
 * a fixed two-column grid (Xiaomi left, iPhone right) shared by every section.
 */
import { Easing } from "remotion";
import { FONT } from "../../theme";
import TL from "./timeline.json";

export const FPS = TL.fps;
export const W = 1080;
export const H = 1920;

/** The one easing curve of the video (identical to blender/shots.py). */
export const ease = Easing.bezier(TL.ease[0], TL.ease[1], TL.ease[2], TL.ease[3]);

export const C = {
  bg: "#070707",
  text: "#FFFFFF",
  dim: "rgba(255,255,255,0.56)",
  same: "rgba(255,255,255,0.42)", // identical specs fade to grey
  faint: "rgba(255,255,255,0.28)",
  line: "rgba(255,255,255,0.78)",
  accent: "#2F80FF", // highlights only
  track: "rgba(255,255,255,0.16)",
};

export const TYPE = {
  family: FONT.family,
  section: { fontSize: 30, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase" as const },
  name: { fontSize: 30, fontWeight: 500, letterSpacing: "-0.01em" },
  value: { fontSize: 62, fontWeight: 700, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" as const },
  label: { fontSize: 28, fontWeight: 500, letterSpacing: "0em" },
  line: { fontSize: 44, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.18 },
  hook: { fontSize: 50, fontWeight: 700, letterSpacing: "-0.025em" },
  row: { fontSize: 34, fontWeight: 500, fontVariantNumeric: "tabular-nums" as const },
};

/**
 * Grid. Column centres come from the Blender camera framing (phones at x = -/+52 mm,
 * 85 mm lens at 1 m), so text sits exactly under its phone. Safe zones: top 150,
 * bottom 400, right 120 px.
 */
export const GRID = {
  colX: [285, 757] as const,
  colW: 404,
  sectionY: 196,
  blockY: 1120,
  rowGap: 112,
  safeBottom: H - 400,
};
