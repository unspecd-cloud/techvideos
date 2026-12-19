import React from "react";
import { AbsoluteFill, interpolateColors, Sequence, useCurrentFrame } from "remotion";
import { FONT, KEYNOTE, SAFE_RECT, VIDEO, sec } from "../../theme";
import { easeBetween } from "../../lib/motion";
import { CountUp, formatNumber } from "../../components/CountUp";
import { Hook } from "../../components/Hook";
import { SpecBar } from "../../components/SpecBar";
import { GENS, sameAsPrev } from "./data";
import { BEATS as B, TOTAL, type BeatName } from "./timeline";

const C = KEYNOTE.colors;

/* ------------------------------------------------------------------ */
/* Beat: one entrance + one exit, same curve, same direction            */
/* ------------------------------------------------------------------ */

/**
 * Shows children from `from` to `to` (seconds). Entrance: fade + rise.
 * Exit: fade + continue rising a little. The exit ends exactly at `to`, where
 * the next beat's entrance starts – nothing overlaps.
 * `hold` skips the entrance or exit (used only where the loop joins).
 */
const Beat: React.FC<{
  from: number;
  to: number;
  children: React.ReactNode;
  holdStart?: boolean;
  holdEnd?: boolean;
}> = ({ from, to, children, holdStart = false, holdEnd = false }) => {
  const frame = useCurrentFrame();
  const f = sec(from);
  const t = sec(to);
  if (frame < f || frame >= t) return null;
  const inP = holdStart ? 1 : easeBetween(frame, f, f + sec(KEYNOTE.enter), KEYNOTE.ease);
  const outP = holdEnd ? 0 : easeBetween(frame, t - sec(KEYNOTE.exit), t, KEYNOTE.ease);
  return (
    <AbsoluteFill
      style={{
        opacity: inP * (1 - outP),
        transform: `translateY(${(1 - inP) * KEYNOTE.rise - outP * KEYNOTE.rise * 0.5}px)`,
      }}
    >
      <Sequence from={f} durationInFrames={t - f} layout="none">
        {children}
      </Sequence>
    </AbsoluteFill>
  );
};

const beat = (name: BeatName) => B[name];
const span = (a: BeatName, b: BeatName) => ({ from: B[a].from, to: B[b].to });

/* ------------------------------------------------------------------ */
/* Typography                                                           */
/* ------------------------------------------------------------------ */

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      position: "absolute",
      left: SAFE_RECT.x,
      width: SAFE_RECT.width,
      top: KEYNOTE.y.label,
      textAlign: "center",
      fontFamily: FONT.family,
      fontWeight: FONT.weight.bold,
      fontSize: KEYNOTE.size.label,
      letterSpacing: "0.16em",
      color: C.grey,
      textTransform: "uppercase",
    }}
  >
    {children}
  </div>
);

const Title: React.FC<{ children: React.ReactNode; top?: number; size?: number; color?: string }> = ({
  children,
  top = KEYNOTE.y.title,
  size = KEYNOTE.size.title,
  color = C.text,
}) => (
  <div
    style={{
      position: "absolute",
      left: SAFE_RECT.x,
      width: SAFE_RECT.width,
      top,
      textAlign: "center",
      fontFamily: FONT.family,
      fontWeight: FONT.weight.headline,
      fontSize: size,
      lineHeight: 1.08,
      letterSpacing: "-0.03em",
      color,
    }}
  >
    {children}
  </div>
);

const NewTag: React.FC<{ delay?: number; inline?: boolean }> = ({ delay = 0, inline = false }) => {
  const frame = useCurrentFrame();
  const p = easeBetween(frame, delay, delay + sec(KEYNOTE.enter), KEYNOTE.ease);
  return (
    <span
      style={{
        display: "inline-block",
        marginLeft: inline ? 16 : 0,
        verticalAlign: inline ? "middle" : undefined,
        padding: "5px 12px 4px",
        borderRadius: 8,
        border: `1.5px solid ${C.accent}`,
        color: C.accent,
        fontFamily: FONT.family,
        fontWeight: FONT.weight.number,
        fontSize: KEYNOTE.size.tag,
        letterSpacing: "0.14em",
        lineHeight: 1,
        opacity: p,
        transform: `translateY(${(1 - p) * 10}px)`,
      }}
    >
      NEW
    </span>
  );
};

/* ------------------------------------------------------------------ */
/* Three-column grid                                                    */
/* ------------------------------------------------------------------ */

type Cell = {
  content: React.ReactNode;
  /** Same as the previous generation → fades to grey. */
  same?: boolean;
  isNew?: boolean;
};

const Value: React.FC<{ cell: Cell; index: number; top: number; size: number }> = ({ cell, index, top, size }) => {
  const frame = useCurrentFrame();
  const d = sec(index * KEYNOTE.columnStagger);
  const p = easeBetween(frame, d, d + sec(KEYNOTE.enter), KEYNOTE.ease);
  // Unchanged values are shown white first, then fade to grey: "nothing new here".
  const grey = cell.same ? easeBetween(frame, sec(0.65), sec(1.15), KEYNOTE.ease) : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: KEYNOTE.columns[index] - KEYNOTE.columnWidth / 2,
        width: KEYNOTE.columnWidth,
        top,
        textAlign: "center",
        fontFamily: FONT.family,
        fontWeight: FONT.weight.number,
        fontSize: size,
        letterSpacing: "-0.03em",
        lineHeight: 1.05,
        color: interpolateColors(grey, [0, 1], [C.text, C.unchanged]),
        opacity: p,
        transform: `translateY(${(1 - p) * KEYNOTE.rise}px)`,
      }}
    >
      {cell.content}
      {cell.isNew ? (
        <div style={{ marginTop: 14 }}>
          <NewTag delay={d + sec(0.35)} />
        </div>
      ) : null}
    </div>
  );
};

const Columns: React.FC<{ cells: [Cell, Cell, Cell]; top?: number; size?: number }> = ({ cells, top = KEYNOTE.y.values, size = KEYNOTE.size.value }) => (
  <>
    {cells.map((c, i) => (
      <Value key={i} cell={c} index={i} top={top} size={size} />
    ))}
  </>
);

const Unit: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ fontSize: KEYNOTE.size.unit, fontWeight: FONT.weight.bold, color: C.grey, marginLeft: 6, letterSpacing: 0 }}>{children}</span>
);

const Count: React.FC<{ value: number; decimals?: number; from?: number; index: number }> = ({ value, decimals = 0, from, index }) => (
  <CountUp
    value={value}
    from={from ?? value * 0.82}
    decimals={decimals}
    delay={sec(index * KEYNOTE.columnStagger)}
    durationInFrames={sec(0.9)}
    easing={KEYNOTE.ease}
  />
);

const cells = (fn: (g: (typeof GENS)[number], i: number) => Cell): [Cell, Cell, Cell] =>
  [fn(GENS[0], 0), fn(GENS[1], 1), fn(GENS[2], 2)] as [Cell, Cell, Cell];

/* ------------------------------------------------------------------ */
/* Sections                                                             */
/* ------------------------------------------------------------------ */

const HookText: React.FC<{ delay?: number }> = ({ delay = 0 }) => (
  <Hook text={"16 Pro\nvs 17 Pro\nvs 18 Pro"} muted={["vs"]} variant="calm" delay={delay} centerY={SAFE_RECT.y + 190} fontSize={KEYNOTE.size.hook} />
);

export const Overlay: React.FC = () => {
  const priceSize = 60;
  return (
    <AbsoluteFill>
      {/* 1. Hook. The first beat is already fully visible on frame 0 (loop). */}
      <Beat from={0} to={B.hookA.to} holdStart>
        <HookText delay={-sec(2)} />
      </Beat>
      <Beat {...beat("hookB")}>
        <Hook text={"Here's what\nactually changed"} highlight={["changed"]} variant="calm" centerY={SAFE_RECT.y + 150} fontSize={KEYNOTE.size.hook} />
      </Beat>

      {/* 2. Design */}
      <Beat {...beat("names")}>
        <Columns cells={cells((g) => ({ content: g.short }))} size={54} />
      </Beat>
      <Beat {...span("weight", "frame")}>
        <Label>Design</Label>
      </Beat>
      <Beat {...beat("weight")}>
        <Title>Weight</Title>
        <Columns
          cells={cells((g, i) => ({
            content: (
              <>
                <Count value={g.weight} index={i} />
                <Unit>g</Unit>
              </>
            ),
            same: sameAsPrev("weight", i),
          }))}
        />
      </Beat>
      <Beat {...beat("thickness")}>
        <Title>Thickness</Title>
        <Columns
          cells={cells((g, i) => ({
            content: (
              <>
                {formatNumber(g.depth, 2)}
                <Unit>mm</Unit>
              </>
            ),
            same: sameAsPrev("depth", i),
          }))}
        />
      </Beat>
      <Beat {...beat("frame")}>
        <Title>Frame</Title>
        <Columns
          size={50}
          cells={cells((g, i) => ({
            content: g.frame,
            same: sameAsPrev("frame", i),
            isNew: i > 0 && !sameAsPrev("frame", i),
          }))}
        />
      </Beat>

      {/* 3. Performance */}
      <Beat {...beat("chipClose")}>
        <Label>18 Pro</Label>
        <Title>{GENS[2].chip} chip</Title>
      </Beat>
      <Beat {...beat("chips")}>
        <Columns size={56} cells={cells((g) => ({ content: g.chip }))} />
      </Beat>
      <Beat {...beat("gpu")}>
        <Title>GPU cores</Title>
        <Columns
          cells={cells((g, i) => ({
            content: g.gpuCores,
            same: sameAsPrev("gpuCores", i),
          }))}
        />
      </Beat>

      {/* 4. Camera close-ups */}
      <Beat {...beat("cam16")}>
        <Label>16 Pro</Label>
        <Title>12MP 5x telephoto</Title>
      </Beat>
      <Beat {...beat("cam17")}>
        <Label>17 Pro</Label>
        <Title>
          48MP 8x telephoto
          <NewTag inline delay={sec(0.4)} />
        </Title>
      </Beat>
      <Beat {...beat("cam18")}>
        <Label>18 Pro</Label>
        <Title>
          Variable aperture
          <NewTag inline delay={sec(0.4)} />
        </Title>
      </Beat>

      {/* 5. Battery */}
      <Beat {...beat("battery")}>
        <Label>Battery</Label>
        <Title>Video playback</Title>
        {GENS.map((g, i) => (
          <div key={g.short} style={{ position: "absolute", left: KEYNOTE.columns[i] - KEYNOTE.columnWidth / 2, top: 1000 }}>
            <SpecBar
              variant="keynote"
              label={g.short}
              value={g.videoHours}
              max={40}
              unit="h"
              delay={sec(0.15 + i * KEYNOTE.columnStagger)}
              width={KEYNOTE.columnWidth}
              height={330}
            />
          </div>
        ))}
      </Beat>

      {/* 6. Display */}
      <Beat {...span("size", "refresh")}>
        <Label>Display</Label>
      </Beat>
      <Beat {...beat("size")}>
        <Title>Screen size</Title>
        <Columns
          cells={cells((g, i) => ({
            content: (
              <>
                {formatNumber(g.displayIn, 1)}
                <Unit>in</Unit>
              </>
            ),
            same: sameAsPrev("displayIn", i),
          }))}
        />
      </Beat>
      <Beat {...beat("brightness")}>
        <Title>Peak brightness</Title>
        <Columns
          size={66}
          cells={cells((g, i) => ({
            content: (
              <>
                <Count value={g.peakNits} index={i} from={i === 0 ? g.peakNits * 0.8 : GENS[0].peakNits} />
                <div style={{ fontSize: KEYNOTE.size.unit, fontWeight: FONT.weight.bold, color: C.grey, marginTop: 6, letterSpacing: 0 }}>nits</div>
              </>
            ),
            same: sameAsPrev("peakNits", i),
          }))}
        />
      </Beat>
      <Beat {...beat("refresh")}>
        <Title>Refresh rate</Title>
        <Columns
          cells={cells((g, i) => ({
            content: (
              <>
                {g.refreshHz}
                <Unit>Hz</Unit>
              </>
            ),
            same: sameAsPrev("refreshHz", i),
          }))}
        />
      </Beat>

      {/* 7. Price */}
      <Beat {...beat("price")}>
        <Columns
          top={1040}
          size={priceSize}
          cells={cells((g, i) => ({
            content: (
              <>
                <div>
                  $<Count value={g.usd} index={i} />
                </div>
                <div style={{ fontSize: priceSize * 0.62, color: C.grey, marginTop: 8 }}>
                  / €<Count value={g.eur} index={i} />
                </div>
                {g.refurb ? (
                  <div style={{ marginTop: 10, fontSize: KEYNOTE.size.tag, color: C.grey, letterSpacing: "0.14em", fontWeight: FONT.weight.bold }}>REFURB</div>
                ) : null}
              </>
            ),
          }))}
        />
        <div
          style={{
            position: "absolute",
            left: SAFE_RECT.x,
            width: SAFE_RECT.width,
            top: KEYNOTE.y.footnote,
            textAlign: "center",
            fontFamily: FONT.family,
            fontWeight: FONT.weight.body,
            fontSize: KEYNOTE.size.label,
            color: C.grey,
          }}
        >
          Current prices, Dec 2026, 256 GB
        </div>
      </Beat>

      {/* 8. Biggest jump */}
      <Beat {...beat("jump1")}>
        <Title>Biggest jump</Title>
        <Title top={1390} size={64}>
          16 Pro <span style={{ color: C.accent }}>→</span> 17 Pro
        </Title>
      </Beat>
      <Beat {...beat("jump2")}>
        <Title>
          48MP telephoto
          <br />
          +6 h video
        </Title>
      </Beat>

      {/* 9. Upgrade guide */}
      <Beat {...beat("up16")}>
        <Title>Have a 16 Pro?</Title>
        <Title top={1390} size={84} color={C.accent}>
          Upgrade.
        </Title>
      </Beat>
      <Beat {...beat("up17")}>
        <Title>Have a 17 Pro?</Title>
        <Title top={1390} size={84}>
          Keep it.
        </Title>
      </Beat>

      {/* 10. Outro */}
      <Beat {...beat("question")}>
        <Title>Which one do you have?</Title>
      </Beat>
      <Beat {...beat("follow")}>
        <Title>Follow for more</Title>
        <div
          style={{
            position: "absolute",
            left: SAFE_RECT.x,
            width: SAFE_RECT.width,
            top: KEYNOTE.y.footnote + 80,
            textAlign: "center",
            fontFamily: FONT.family,
            fontSize: 26,
            color: C.grey,
          }}
        >
          Sources: apple.com, retailers
        </div>
      </Beat>

      {/* Loop: hook text returns so the last frame matches frame 0. */}
      <Beat from={B.loop.from + 0.1} to={TOTAL + 1 / VIDEO.fps} holdEnd>
        <HookText />
      </Beat>
    </AbsoluteFill>
  );
};
