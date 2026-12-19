import React from "react";
import { FONT, KEYNOTE } from "../theme";

/** Small outlined tag, e.g. "ONLY" or "NEW". Accent outline, no fill, no glow. */
export const Tag: React.FC<{ label: string; tone?: "accent" | "neutral"; style?: React.CSSProperties }> = ({
  label,
  tone = "accent",
  style,
}) => {
  const c = tone === "accent" ? KEYNOTE.colors.accent : KEYNOTE.colors.grey;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: 34,
        padding: "0 12px",
        borderRadius: 8,
        border: `2px solid ${c}`,
        color: c,
        fontFamily: FONT.family,
        fontSize: 18,
        fontWeight: 700,
        letterSpacing: 2.4,
        lineHeight: 1,
        textTransform: "uppercase",
        ...style,
      }}
    >
      {label}
    </span>
  );
};
