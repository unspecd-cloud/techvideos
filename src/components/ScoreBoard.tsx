import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONT, LAYOUT, SAFE_RECT, SPACE } from "../theme";
import { easeBetween, springAt } from "../lib/motion";

export type ScoreEvent = { frame: number; winner: "a" | "b" };

export type ScoreBoardProps = {
  nameA: string;
  nameB: string;
  /** Absolute frames at which a point is awarded. */
  events: ScoreEvent[];
  /** Frame range during which the board is shown. */
  showFrom: number;
  hideFrom?: number;
  top?: number;
};

const Side: React.FC<{ name: string; score: number; popFrame: number | null; leading: boolean; align: "left" | "right" }> = ({
  name,
  score,
  popFrame,
  leading,
  align,
}) => {
  const frame = useCurrentFrame();
  const pop = popFrame === null ? 1 : springAt(frame, popFrame, "pop");
  const flash = popFrame === null ? 0 : 1 - easeBetween(frame, popFrame, popFrame + 30, EASE.out);
  const lead = springAt(frame, popFrame ?? 0, "smooth");
  const nameColor = leading ? interpolateColors(lead, [0, 1], [COLORS.textDim, COLORS.accentBright]) : COLORS.textDim;
  const scoreEl = (
    <span
      style={{
        display: "inline-block",
        minWidth: FONT.size.score * 0.8,
        textAlign: "center",
        fontSize: FONT.size.score,
        fontWeight: FONT.weight.number,
        ...FONT.numeric,
        color: flash > 0.02 ? interpolateColors(flash, [0, 1], [COLORS.text, COLORS.accentBright]) : COLORS.text,
        transform: `scale(${interpolate(pop, [0, 1], [1.6, 1])})`,
        textShadow: `0 0 ${30 * flash}px ${COLORS.accent}`,
      }}
    >
      {score}
    </span>
  );
  const nameEl = (
    <span style={{ fontSize: FONT.size.small, fontWeight: FONT.weight.headline, letterSpacing: FONT.tracking.caps, color: nameColor }}>
      {name}
    </span>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: SPACE.md, flex: 1, justifyContent: align === "left" ? "flex-start" : "flex-end" }}>
      {align === "left" ? (
        <>
          {nameEl}
          {scoreEl}
        </>
      ) : (
        <>
          {scoreEl}
          {nameEl}
        </>
      )}
    </div>
  );
};

/** Compact live score tally. Pops whenever a round awards a point. */
export const ScoreBoard: React.FC<ScoreBoardProps> = ({ nameA, nameB, events, showFrom, hideFrom = Infinity, top = LAYOUT.scoreboardTop }) => {
  const frame = useCurrentFrame();
  const past = events.filter((e) => e.frame <= frame);
  const a = past.filter((e) => e.winner === "a").length;
  const b = past.length - a;
  const lastA = [...past].reverse().find((e) => e.winner === "a")?.frame ?? null;
  const lastB = [...past].reverse().find((e) => e.winner === "b")?.frame ?? null;

  const enter = springAt(frame, showFrom, "snappy");
  const exit = Number.isFinite(hideFrom) ? easeBetween(frame, hideFrom, hideFrom + 18, EASE.in) : 0;
  const vis = enter * (1 - exit);
  if (vis <= 0.001) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE_RECT.x,
        width: SAFE_RECT.width,
        top,
        display: "flex",
        justifyContent: "center",
        opacity: vis,
        transform: `translateY(${(1 - enter) * -60 + exit * -40}px)`,
        fontFamily: FONT.family,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          width: "100%",
          padding: `${SPACE.sm}px ${SPACE.lg}px`,
          borderRadius: 999,
          background: COLORS.panel,
          border: `1px solid ${COLORS.panelBorder}`,
          backdropFilter: "blur(12px)",
          boxShadow: "0 10px 40px rgba(0,0,0,0.45)",
        }}
      >
        <Side name={nameA} score={a} popFrame={lastA} leading={a > b} align="left" />
        <span style={{ color: COLORS.textFaint, fontWeight: FONT.weight.bold, fontSize: FONT.size.small, margin: `0 ${SPACE.sm}px` }}>VS</span>
        <Side name={nameB} score={b} popFrame={lastB} leading={b > a} align="right" />
      </div>
    </div>
  );
};
