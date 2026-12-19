import React from "react";
import { useCurrentFrame } from "remotion";
import { presence, progress } from "../lib/motion";
import { KEYNOTE, sec } from "../theme";

/** Delay between sibling columns / rows entering. */
const STAGGER = sec(KEYNOTE.columnStagger);
const COUNT = 36;

/**
 * Keynote range bar (see SpecBar for spring/column bars): thin horizontal bar that grows from the left to `fraction` of its track.
 * Used for proportional comparisons (hours, zoom range). It shrinks back to
 * the left while fading on exit, mirroring the entrance.
 * `start`/`end` (0..1) allow drawing a range instead of a bar from zero.
 */
export const RangeBar: React.FC<{
  inAt: number;
  out: number;
  width: number;
  fraction: number;
  start?: number;
  same?: boolean;
  style?: React.CSSProperties;
}> = ({ inAt, out, width, fraction, start = 0, same = false, style }) => {
  const frame = useCurrentFrame();
  const grow = progress(frame, inAt + STAGGER, COUNT);
  const shrink = progress(frame, out - sec(KEYNOTE.exit), sec(KEYNOTE.exit));
  const p = presence(frame, inAt, out, { travel: 0 });
  const f = start + (fraction - start) * grow * (1 - shrink * 0.6);
  return (
    <div style={{ position: "relative", width, height: 8, marginTop: 26, opacity: p.opacity, ...style }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 4, background: KEYNOTE.colors.hairline }} />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: start * width,
          width: Math.max(f - start, 0) * width,
          borderRadius: 4,
          background: same ? KEYNOTE.colors.unchanged : KEYNOTE.colors.text,
        }}
      />
    </div>
  );
};
