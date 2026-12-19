import React from "react";
import { useCurrentFrame } from "remotion";
import { presence } from "../lib/motion";
import { FONT, GRID2, KEYNOTE, sec } from "../theme";

/** Delay between sibling columns / rows entering. */
const STAGGER = sec(KEYNOTE.columnStagger);
import { Tag } from "./Tag";

export type SpecCell = {
  value: React.ReactNode;
  /** Small line under the value (unit, context). */
  sub?: React.ReactNode;
  /** Optional tag above the value, e.g. "ONLY". */
  tag?: string;
  /** Extra content under the value (e.g. a SpecBar). */
  extra?: React.ReactNode;
};

/**
 * Two or three columns side by side on the shared grid, with an optional
 * small label above. Identical values are rendered grey, different ones white,
 * so viewers see at a glance where the devices differ.
 *
 * Entrance: label first, then columns left to right, each fading in while
 * rising. Exit: everything together, sinking back the same way.
 */
export const SpecColumns: React.FC<{
  inAt: number;
  out: number;
  y: number;
  label?: React.ReactNode;
  cells: SpecCell[];
  /** true = all values identical → grey. */
  same?: boolean;
  valueSize?: number;
  /** Vertical anchor of the block: "top" (default) or "center". */
}> = ({ inAt, out, y, label, cells, same = false, valueSize = KEYNOTE.size.value }) => {
  const frame = useCurrentFrame();
  const n = cells.length;
  const colW = (GRID2.width - GRID2.gutter * (n - 1)) / n;
  const valueColor = same ? KEYNOTE.colors.unchanged : KEYNOTE.colors.text;
  const subColor = same ? KEYNOTE.colors.unchanged : KEYNOTE.colors.grey;
  const lab = presence(frame, inAt, out);

  return (
    <div style={{ position: "absolute", left: GRID2.left, top: y, width: GRID2.width, fontFamily: FONT.family }}>
      {label ? (
        <div
          style={{
            height: 40,
            textAlign: "center",
            color: KEYNOTE.colors.grey,
            fontSize: KEYNOTE.size.label,
            fontWeight: 600,
            letterSpacing: 3,
            textTransform: "uppercase",
            opacity: lab.opacity,
            transform: `translateY(${lab.offset}px)`,
          }}
        >
          {label}
          {same ? (
            <span style={{ marginLeft: 14, color: KEYNOTE.colors.unchanged }}>· Same</span>
          ) : null}
        </div>
      ) : null}
      <div style={{ display: "flex", gap: GRID2.gutter, marginTop: label ? 28 : 0 }}>
        {cells.map((c, i) => {
          const p = presence(frame, inAt + STAGGER * (i + 1), out);
          return (
            <div
              key={i}
              style={{
                width: colW,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                opacity: p.opacity,
                transform: `translateY(${p.offset}px)`,
              }}
            >
              <div style={{ height: 44, display: "flex", alignItems: "flex-start" }}>
                {c.tag ? <Tag label={c.tag} /> : null}
              </div>
              <div
                style={{
                  color: valueColor,
                  fontSize: valueSize,
                  fontWeight: 700,
                  letterSpacing: -2 * (valueSize / KEYNOTE.size.value),
                  lineHeight: 1.05,
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {c.value}
              </div>
              {c.sub ? (
                <div
                  style={{
                    marginTop: 14,
                    color: subColor,
                    fontSize: 34 - 4,
                    fontWeight: 500,
                    letterSpacing: -0.3,
                    whiteSpace: "nowrap",
                  }}
                >
                  {c.sub}
                </div>
              ) : null}
              {c.extra}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Smaller unit after a big number. */
export const Unit: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ fontSize: "0.5em", fontWeight: 600, letterSpacing: 0, marginLeft: "0.18em", opacity: 0.75 }}>
    {children}
  </span>
);
