import React from "react";
import { useCurrentFrame } from "remotion";
import { presence } from "../lib/motion";
import { FONT, GRID2, KEYNOTE } from "../theme";

/**
 * Two-step outro so no more than one idea is on screen at a time:
 * 1. the question, 2. the call to follow plus the small source line.
 */
export const Outro: React.FC<{
  inAt: number;
  switchAt: number;
  out: number;
  y: number;
  question: string;
  follow: string;
  source: string;
}> = ({ inAt, switchAt, out, y, question, follow, source }) => {
  const frame = useCurrentFrame();
  const q = presence(frame, inAt, switchAt);
  const f = presence(frame, switchAt, out);
  const base: React.CSSProperties = {
    position: "absolute",
    left: GRID2.left,
    width: GRID2.width,
    top: y,
    textAlign: "center",
    fontFamily: FONT.family,
  };
  return (
    <>
      <div
        style={{
          ...base,
          color: KEYNOTE.colors.text,
          fontSize: KEYNOTE.size.title,
          fontWeight: 700,
          letterSpacing: -1.6,
          lineHeight: 1.08,
          opacity: q.opacity,
          transform: `translateY(${q.offset}px)`,
        }}
      >
        {question}
      </div>
      <div style={{ ...base, opacity: f.opacity, transform: `translateY(${f.offset}px)` }}>
        <div
          style={{
            color: KEYNOTE.colors.text,
            fontSize: KEYNOTE.size.title,
            fontWeight: 700,
            letterSpacing: -1.6,
          }}
        >
          {follow}
        </div>
        <div style={{ marginTop: 26, color: KEYNOTE.colors.grey, fontSize: 22, fontWeight: 500 }}>
          {source}
        </div>
      </div>
    </>
  );
};
