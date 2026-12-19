import React from "react";
import { useCurrentFrame } from "remotion";
import { presence } from "../lib/motion";
import { FONT, GRID2, KEYNOTE, sec } from "../theme";

/** Delay between sibling columns / rows entering. */
const STAGGER = sec(KEYNOTE.columnStagger);
import { Tag } from "./Tag";

export type PriceCell = { ram?: string; usd: string; eur: string } | null;
export type PriceRow = { storage: string; cells: PriceCell[] };

/**
 * Storage options as rows, one column per device, same grid as SpecColumns.
 * Rows enter one by one from the smallest option to the largest.
 * A cell is null when a device is not sold with that option; the other
 * device's cell is then highlighted with the accent and an "ONLY" tag.
 */
export const PriceTable: React.FC<{
  inAt: number;
  out: number;
  y: number;
  headers: string[];
  rows: PriceRow[];
  rowInterval: number;
  footer: string[];
}> = ({ inAt, out, y, headers, rows, rowInterval, footer }) => {
  const frame = useCurrentFrame();
  const n = headers.length;
  const colW = (GRID2.width - GRID2.gutter * (n - 1)) / n;
  const head = presence(frame, inAt, out);
  const rowsStart = inAt + sec(KEYNOTE.enter);
  const lastRowIn = rowsStart + rowInterval * (rows.length - 1);
  const foot = presence(frame, lastRowIn + STAGGER * 2, out);
  const rowH = 156;

  return (
    <div style={{ position: "absolute", left: GRID2.left, top: y, width: GRID2.width, fontFamily: FONT.family }}>
      {/* column headers */}
      <div style={{ display: "flex", gap: GRID2.gutter, opacity: head.opacity, transform: `translateY(${head.offset}px)` }}>
        {headers.map((h) => (
          <div
            key={h}
            style={{
              width: colW,
              color: KEYNOTE.colors.text,
              fontSize: 46 - 6,
              fontWeight: 700,
              letterSpacing: -0.6,
              paddingBottom: 22,
              borderBottom: `2px solid ${KEYNOTE.colors.hairline}`,
            }}
          >
            {h}
          </div>
        ))}
      </div>
      {rows.map((r, ri) => {
        const p = presence(frame, rowsStart + rowInterval * ri, out);
        const missing = r.cells.some((c) => c === null);
        return (
          <div
            key={r.storage}
            style={{
              display: "flex",
              gap: GRID2.gutter,
              height: rowH,
              opacity: p.opacity,
              transform: `translateY(${p.offset}px)`,
            }}
          >
            {r.cells.map((c, ci) => {
              const only = missing && c !== null;
              return (
                <div
                  key={ci}
                  style={{
                    width: colW,
                    paddingTop: 26,
                    borderBottom: `1px solid ${KEYNOTE.colors.hairline}`,
                  }}
                >
                  {c ? (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: 14, height: 46 }}>
                        <span
                          style={{
                            fontSize: 40,
                            fontWeight: 700,
                            letterSpacing: -1,
                            color: only ? KEYNOTE.colors.accent : KEYNOTE.colors.text,
                          }}
                        >
                          {r.storage}
                        </span>
                        {only ? <Tag label="Only" /> : null}
                        {!only && c.ram ? (
                          <span style={{ fontSize: 22, fontWeight: 500, color: KEYNOTE.colors.grey }}>{c.ram}</span>
                        ) : null}
                      </div>
                      <div
                        style={{
                          marginTop: 12,
                          fontSize: 32,
                          fontWeight: 500,
                          letterSpacing: -0.4,
                          color: KEYNOTE.colors.text,
                          fontVariantNumeric: "tabular-nums",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.usd}
                        <span style={{ color: KEYNOTE.colors.grey }}> / </span>
                        {c.eur}
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ height: 46, display: "flex", alignItems: "center" }}>
                        <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1, color: KEYNOTE.colors.unchanged }}>
                          {r.storage}
                        </span>
                      </div>
                      <div style={{ marginTop: 12, fontSize: 32, fontWeight: 500, color: KEYNOTE.colors.unchanged }}>Not offered</div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
      <div
        style={{
          marginTop: 34,
          textAlign: "center",
          color: KEYNOTE.colors.grey,
          fontSize: 22,
          fontWeight: 500,
          lineHeight: 1.5,
          opacity: foot.opacity,
          transform: `translateY(${foot.offset}px)`,
        }}
      >
        {footer.map((f) => (
          <div key={f}>{f}</div>
        ))}
      </div>
    </div>
  );
};
