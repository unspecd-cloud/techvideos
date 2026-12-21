import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import TL from "./timeline.json";
import { C, ease, FPS, TYPE } from "./style";

/** Seconds since the start of the current <Sequence>. */
export const useT = () => useCurrentFrame() / FPS;

const IN = TL.textIn;
const OUT = TL.textOut;
const RISE = 18; // px: entrances rise into place, exits continue upward (matching direction)

/** Entrance/exit state for an element visible from tIn to tOut (section seconds). */
export const presence = (t: number, tIn: number, tOut: number) => {
  const a = ease(Math.min(Math.max((t - tIn) / IN, 0), 1));
  const b = ease(Math.min(Math.max((t - tOut) / OUT, 0), 1));
  return { opacity: a * (1 - b), y: RISE * (1 - a) - RISE * b, visible: t >= tIn && t <= tOut + OUT };
};

export const Reveal: React.FC<{
  tIn: number;
  tOut: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ tIn, tOut, style, children }) => {
  const t = useT();
  const p = presence(t, tIn, tOut);
  if (!p.visible) return null;
  return (
    <div style={{ ...style, opacity: p.opacity, transform: `translateY(${p.y}px)` }}>{children}</div>
  );
};

/** Number counting up with the shared easing curve; finishes exactly at t1. */
export const countValue = (t: number, t0: number, t1: number, target: number) =>
  target * ease(Math.min(Math.max((t - t0) / Math.max(t1 - t0, 1e-6), 0), 1));

export const fmt = (n: number, decimals = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const OnlyTag: React.FC = () => (
  <span
    style={{
      display: "inline-block",
      background: C.accent,
      color: "#fff",
      borderRadius: 999,
      padding: "6px 16px 5px",
      fontFamily: TYPE.family,
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: "0.12em",
      marginBottom: 14,
    }}
  >
    ONLY
  </span>
);

export const fade = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
