import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONT, KEYNOTE, SAFE_RECT, SPACE, TIMING, sec } from "../theme";
import { drift, easeBetween, springAt } from "../lib/motion";

export type HookProps = {
  text: string;
  /** Words (case-insensitive, punctuation ignored) drawn in the accent colour. */
  highlight?: string[];
  delay?: number;
  /** Vertical position of the text block's centre (px). */
  centerY?: number;
  fontSize?: number;
  /**
   * "pop" (default): bouncy word pop-in with underline glow.
   * "calm": keynote style – words fade and rise with one bezier curve, no
   * scale, rotation, glow or breathing.
   */
  variant?: "pop" | "calm";
  /** Words drawn in grey (secondary), e.g. "vs". */
  muted?: string[];
};

const clean = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

/** Big headline that pops in word by word. */
export const Hook: React.FC<HookProps> = ({
  text,
  highlight = [],
  delay = 0,
  centerY = SAFE_RECT.y + SAFE_RECT.height * 0.3,
  fontSize = FONT.size.hook,
  variant = "pop",
  muted = [],
}) => {
  const frame = useCurrentFrame();
  // "\n" forces a line break (used by the calm variant for stacked titles).
  const words = text.replace(/\n/g, " \n ").split(/ +/).filter(Boolean);
  const hl = new Set(highlight.map(clean));
  const mu = new Set(muted.map(clean));
  const stagger = sec(TIMING.hook.wordStagger);
  const calm = variant === "calm";
  const breathe = calm ? 1 : 1 + drift(frame, 4, 0.012);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE_RECT.x,
        width: SAFE_RECT.width,
        top: centerY,
        transform: `translateY(-50%) scale(${breathe})`,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        columnGap: fontSize * 0.26,
        rowGap: SPACE.xs,
        fontFamily: FONT.family,
        fontWeight: FONT.weight.number,
        fontSize,
        lineHeight: 1.02,
        letterSpacing: FONT.tracking.headline,
        textTransform: calm ? "none" : "uppercase",
        textAlign: "center",
      }}
    >
      {words.map((w, i) => {
        if (w === "\n") return <span key={i} style={{ flexBasis: "100%", height: 0 }} />;
        if (calm) {
          const p = easeBetween(frame, delay + i * sec(0.05), delay + i * sec(0.05) + sec(KEYNOTE.enter), KEYNOTE.ease);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                color: hl.has(clean(w)) ? KEYNOTE.colors.accent : mu.has(clean(w)) ? KEYNOTE.colors.grey : KEYNOTE.colors.text,
                fontWeight: mu.has(clean(w)) ? FONT.weight.body : FONT.weight.headline,
                opacity: p,
                transform: `translateY(${(1 - p) * KEYNOTE.rise}px)`,
              }}
            >
              {w}
            </span>
          );
        }
        const start = delay + i * stagger;
        const p = springAt(frame, start, "pop");
        const isHl = hl.has(clean(w));
        const underline = springAt(frame, start + 6, "snappy");
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              position: "relative",
              color: isHl ? COLORS.accent : COLORS.text,
              opacity: interpolate(p, [0, 0.35], [0, 1], { extrapolateRight: "clamp" }),
              transform: `translateY(${(1 - p) * 70}px) scale(${0.35 + 0.65 * p}) rotate(${(1 - p) * -7}deg)`,
              textShadow: isHl ? `0 0 40px ${COLORS.accentGlow}` : "0 6px 30px rgba(0,0,0,0.5)",
            }}
          >
            {w}
            {isHl ? (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: -fontSize * 0.06,
                  height: fontSize * 0.08,
                  borderRadius: 99,
                  background: COLORS.accent,
                  transformOrigin: "left center",
                  transform: `scaleX(${underline})`,
                  boxShadow: `0 0 24px ${COLORS.accentGlow}`,
                }}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
};
