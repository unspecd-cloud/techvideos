import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { EASE, FONT, TIMING, sec } from "../theme";

export type CountUpProps = {
  value: number;
  from?: number;
  /** Frame (relative to the parent Sequence) where counting starts. */
  delay?: number;
  durationInFrames?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  style?: React.CSSProperties;
  /** Override the count curve (e.g. KEYNOTE_EASE). */
  easing?: (t: number) => number;
};

export const formatNumber = (n: number, decimals = 0): string =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Smooth count-up with a bezier settle; tabular digits so nothing jitters. */
export const CountUp: React.FC<CountUpProps> = ({
  value,
  from = 0,
  delay = 0,
  durationInFrames = sec(TIMING.round.countUp),
  decimals = 0,
  prefix = "",
  suffix = "",
  style,
  easing = EASE.count,
}) => {
  const frame = useCurrentFrame();
  const current = interpolate(frame, [delay, delay + durationInFrames], [from, value], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shown = decimals > 0 ? current : Math.round(current);
  return (
    <span style={{ fontFamily: FONT.family, fontWeight: FONT.weight.number, ...FONT.numeric, ...style }}>
      {prefix}
      {formatNumber(shown, decimals)}
      {suffix}
    </span>
  );
};
