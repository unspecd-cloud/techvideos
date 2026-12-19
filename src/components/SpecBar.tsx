import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONT, KEYNOTE, SAFE_RECT, SPACE, TIMING, sec } from "../theme";
import { drift, easeBetween, springAt } from "../lib/motion";
import { CountUp } from "./CountUp";

export type SpecBarProps = {
  label: string;
  value: number;
  /** Value that fills the bar 100%. */
  max: number;
  unit?: string;
  decimals?: number;
  winner?: boolean;
  /** Frame when the bar starts growing. */
  delay?: number;
  /** Frame when the winner glow kicks in. */
  highlightAt?: number;
  width?: number;
  /**
   * "spring" (default): horizontal bar, spring growth, winner glow.
   * "keynote": vertical column bar, one bezier curve, no glow or shine –
   * differences shown by height and white (changed) vs grey (unchanged).
   */
  variant?: "spring" | "keynote";
  /** keynote: full bar height in px. */
  height?: number;
  /** keynote: draw in grey because the value did not change. */
  unchanged?: boolean;
};

/** Spec bar that grows with spring physics; the winner lights up in accent. */
export const SpecBar: React.FC<SpecBarProps> = ({
  label,
  value,
  max,
  unit = "",
  decimals = 0,
  winner = false,
  delay = 0,
  highlightAt = delay + sec(TIMING.round.countUp),
  width = SAFE_RECT.width,
  variant = "spring",
  height = 260,
  unchanged = false,
}) => {
  const frame = useCurrentFrame();
  if (variant === "keynote") {
    return (
      <KeynoteBar value={value} max={max} unit={unit} decimals={decimals} delay={delay} width={width} height={height} unchanged={unchanged} />
    );
  }
  const enter = springAt(frame, delay - 6, "snappy");
  const grow = springAt(frame, delay, "bar");
  const hl = easeBetween(frame, highlightAt, highlightAt + 14, EASE.out);
  const badge = springAt(frame, highlightAt + 4, "pop");
  const shine = easeBetween(frame, highlightAt, highlightAt + 34, EASE.inOut);
  const pulse = 0.8 + drift(frame, 1.6, 0.2);

  const fillRatio = Math.max(0.04, value / max);
  const neutral = "#E9EDF5";
  const fillColor = winner
    ? interpolateColors(hl, [0, 1], [neutral, COLORS.accent])
    : interpolateColors(hl, [0, 1], [neutral, COLORS.loserBar]);
  const glow = winner ? hl * pulse : 0;

  return (
    <div
      style={{
        width,
        fontFamily: FONT.family,
        opacity: interpolate(enter, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }) * (winner ? 1 : 1 - hl * 0.3),
        transform: `translateY(${(1 - enter) * 40}px)`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: SPACE.sm }}>
        <div style={{ display: "flex", alignItems: "center", gap: SPACE.sm }}>
          <span style={{ fontWeight: FONT.weight.headline, fontSize: FONT.size.label, color: COLORS.text, letterSpacing: "-0.01em" }}>
            {label}
          </span>
          {winner ? (
            <span
              style={{
                fontWeight: FONT.weight.number,
                fontSize: FONT.size.small * 0.8,
                letterSpacing: FONT.tracking.caps,
                color: COLORS.text,
                background: COLORS.accent,
                borderRadius: 8,
                padding: "4px 12px",
                transform: `scale(${badge})`,
                opacity: badge,
                boxShadow: `0 0 24px ${COLORS.accentGlow}`,
              }}
            >
              WIN
            </span>
          ) : null}
        </div>
        <span style={{ fontSize: FONT.size.number, color: winner ? interpolateColors(hl, [0, 1], [COLORS.text, COLORS.accentBright]) : COLORS.text }}>
          <CountUp value={value} delay={delay} decimals={decimals} />
          <span style={{ fontSize: "0.45em", fontWeight: FONT.weight.bold, color: COLORS.textDim, marginLeft: 8 }}>{unit}</span>
        </span>
      </div>
      <div
        style={{
          position: "relative",
          height: SPACE.barHeight,
          borderRadius: SPACE.barHeight / 2,
          background: COLORS.track,
          border: `1px solid ${COLORS.panelBorder}`,
          overflow: "visible",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${fillRatio * 100 * grow}%`,
            borderRadius: SPACE.barHeight / 2,
            background: winner
              ? `linear-gradient(90deg, ${fillColor}, ${interpolateColors(hl, [0, 1], [neutral, COLORS.accentBright])})`
              : fillColor,
            boxShadow: glow > 0 ? `0 0 ${30 + 40 * glow}px ${COLORS.accentGlow}, 0 0 ${10 * glow}px ${COLORS.accent}` : "none",
            overflow: "hidden",
          }}
        >
          {winner ? (
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                width: "40%",
                left: `${-40 + shine * 140}%`,
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)",
                opacity: shine > 0 && shine < 1 ? 1 : 0,
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};

const KeynoteBar: React.FC<{
  value: number;
  max: number;
  unit: string;
  decimals: number;
  delay: number;
  width: number;
  height: number;
  unchanged: boolean;
}> = ({ value, max, unit, decimals, delay, width, height, unchanged }) => {
  const frame = useCurrentFrame();
  const dur = sec(1.1);
  const grow = easeBetween(frame, delay, delay + dur, KEYNOTE.ease);
  const barW = Math.min(width * 0.36, 84);
  const fill = unchanged ? KEYNOTE.colors.unchanged : KEYNOTE.colors.text;
  return (
    <div style={{ width, height: height + 110, position: "relative", fontFamily: FONT.family }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 14 + height * (value / max) * grow,
          textAlign: "center",
          color: unchanged ? KEYNOTE.colors.grey : KEYNOTE.colors.text,
          fontSize: KEYNOTE.size.value * 0.82,
          fontWeight: FONT.weight.number,
          letterSpacing: "-0.02em",
        }}
      >
        <CountUp value={value} delay={delay} durationInFrames={dur} decimals={decimals} easing={KEYNOTE.ease} />
        <span style={{ fontSize: KEYNOTE.size.unit, fontWeight: FONT.weight.bold, color: KEYNOTE.colors.grey, marginLeft: 6 }}>{unit}</span>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: (width - barW) / 2,
          width: barW,
          height: Math.max(2, height * (value / max) * grow),
          borderRadius: 10,
          background: fill,
        }}
      />
    </div>
  );
};
