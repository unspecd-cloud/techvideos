import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONT, LAYOUT, SAFE_RECT, SPACE, TIMING, sec } from "../theme";
import { springAt } from "../lib/motion";

export type RoundTitleProps = {
  round: number;
  total: number;
  /** Spec category, e.g. "Battery". */
  title: string;
  delay?: number;
  top?: number;
};

/** "ROUND 1/6" counter with a quick slide-in and a rolling round number. */
export const RoundTitle: React.FC<RoundTitleProps> = ({ round, total, title, delay = 0, top = LAYOUT.roundTitleTop }) => {
  const frame = useCurrentFrame();
  const slide = springAt(frame, delay, "snappy");
  const roll = springAt(frame, delay + 5, "pop");
  const sub = springAt(frame, delay + sec(TIMING.round.subtitleDelay), "snappy");
  const line = springAt(frame, delay + 8, "smooth");

  return (
    <div style={{ position: "absolute", left: SAFE_RECT.x, width: SAFE_RECT.width, top, fontFamily: FONT.family }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: SPACE.md,
          transform: `translateX(${(1 - slide) * -620}px) skewX(${(1 - slide) * -14}deg)`,
          opacity: interpolate(slide, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
        }}
      >
        <span
          style={{
            fontWeight: FONT.weight.number,
            fontSize: FONT.size.title,
            letterSpacing: FONT.tracking.headline,
            color: COLORS.text,
          }}
        >
          ROUND
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "baseline",
            padding: `${SPACE.xs}px ${SPACE.md}px`,
            borderRadius: SPACE.radius,
            background: COLORS.accent,
            boxShadow: `0 0 50px ${COLORS.accentGlow}`,
            color: COLORS.text,
            fontWeight: FONT.weight.number,
            fontSize: FONT.size.title * 0.8,
            ...FONT.numeric,
            overflow: "hidden",
            height: FONT.size.title * 1.02,
          }}
        >
          <span style={{ position: "relative", display: "inline-block", overflow: "hidden", height: "1.1em" }}>
            {/* previous number rolls out, new one rolls in */}
            <span style={{ display: "block", transform: `translateY(${-roll * 110}%)`, opacity: 1 - roll }}>{Math.max(0, round - 1)}</span>
            <span style={{ display: "block", position: "absolute", top: 0, transform: `translateY(${(1 - roll) * 110}%)` }}>{round}</span>
          </span>
          <span style={{ opacity: 0.72, fontSize: "0.7em" }}>/{total}</span>
        </span>
      </div>
      <div
        style={{
          marginTop: SPACE.sm,
          height: 6,
          width: 220,
          borderRadius: 99,
          background: `linear-gradient(90deg, ${COLORS.accent}, transparent)`,
          transformOrigin: "left",
          transform: `scaleX(${line})`,
        }}
      />
      <div
        style={{
          marginTop: SPACE.md,
          fontWeight: FONT.weight.bold,
          fontSize: FONT.size.subtitle,
          letterSpacing: FONT.tracking.caps,
          textTransform: "uppercase",
          color: COLORS.textDim,
          transform: `translateX(${(1 - sub) * -300}px)`,
          opacity: sub,
        }}
      >
        {title}
      </div>
    </div>
  );
};
