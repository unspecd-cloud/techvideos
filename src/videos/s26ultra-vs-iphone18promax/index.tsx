import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { CHARGE_CLAIM, PEAK_NITS, brightnessRamp, chargeMinutesAt, chargeRamp, type Side } from "./screens";
import { Scene3D } from "./Scene3D";
import { b, durationInFrames, preroll } from "./timeline";
import { names, priceRows, spec } from "./content";
import { activeFinish, colorCycle, colorSwitches, finishWeight } from "./colors";
import { iphone18ProMax, s26Ultra } from "./phones";
import { SpecColumns, Unit } from "../../components/SpecColumns";
import { RangeBar } from "../../components/RangeBar";
import { CountUp } from "../../components/CountUp";
import { PriceTable } from "../../components/PriceTable";
import { Outro } from "../../components/Outro";
import { SafeZoneGuide } from "../../components/SafeZoneGuide";
import { presence } from "../../lib/motion";
import { COLORS, FONT, GRID2, KEYNOTE, KEYNOTE_EASE, sec } from "../../theme";

const STAGGER = sec(KEYNOTE.columnStagger);

/** Big number that counts up with the keynote curve, optional small unit. */
const Num: React.FC<{ value: number; at: number; decimals?: number; unit?: string; suffix?: string }> = ({
  value,
  at,
  decimals = 0,
  unit,
  suffix = "",
}) => (
  <>
    <CountUp
      value={value}
      delay={at}
      durationInFrames={36}
      decimals={decimals}
      suffix={suffix}
      easing={KEYNOTE_EASE}
      style={{ fontWeight: 700 }}
    />
    {unit ? <Unit>{unit}</Unit> : null}
  </>
);

/** Peak brightness, counting with the exact curve the 3D screens use (screens.ts). */
const NitsCount: React.FC<{ side: Side }> = ({ side }) => {
  const r = brightnessRamp(side);
  return (
    <>
      <CountUp value={PEAK_NITS[side]} delay={r.at} durationInFrames={r.duration} easing={KEYNOTE_EASE} style={{ fontWeight: 700 }} />
      <Unit>nits</Unit>
    </>
  );
};

/** Charge percent, in step with the phone's charging screen. */
const ChargeCount: React.FC<{ side: Side }> = ({ side }) => {
  const r = chargeRamp(side);
  return (
    <CountUp
      value={CHARGE_CLAIM[side].pct}
      delay={r.at}
      durationInFrames={r.duration}
      easing={Easing.linear}
      suffix="%"
      style={{ fontWeight: 700 }}
    />
  );
};

/** One clock for both phones: proof that both use the same time scale. */
const ChargeClock: React.FC = () => {
  const frame = useCurrentFrame();
  const m = Math.floor(chargeMinutesAt(frame));
  return (
    <span style={{ marginLeft: 14, color: KEYNOTE.colors.unchanged, fontVariantNumeric: "tabular-nums" }}>· {m} min</span>
  );
};

const Watts: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ marginTop: 10, fontSize: 22, fontWeight: 500, color: KEYNOTE.colors.grey, letterSpacing: 0.2, whiteSpace: "nowrap" }}>
    {children}
  </div>
);

export { durationInFrames as S26_VS_IPHONE18_DURATION };
export type S26VsIphone18Props = { showSafeZones: boolean };

/** Top of the text block under the phones. Inside the safe area (≤ 1520). */
const TEXT_Y = 1118;

const beat = (id: string) => ({ inAt: b(id).start, out: b(id).end, y: TEXT_Y });

export const S26UltraVsIphone18ProMax: React.FC<S26VsIphone18Props> = ({ showSafeZones }) => (
  <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
    <Scene3D />
    <ReadabilityShade />
    <HookText />
    <ColorsBeat />
    <SpecColumns
      {...beat("design.size")}
      label="Size"
      valueSize={54}
      cells={[
        { value: `${spec.dims.s.height} × ${spec.dims.s.width}`, sub: "mm" },
        { value: `${spec.dims.i.height} × ${spec.dims.i.width.toFixed(1)}`, sub: "mm" },
      ]}
    />
    <SpecColumns
      {...beat("design.thickness")}
      label="Thickness"
      cells={[
        { value: <Num value={spec.dims.s.depth} decimals={1} at={b("design.thickness").start + 8} unit="mm" /> },
        { value: <Num value={spec.dims.i.depth} decimals={2} at={b("design.thickness").start + 16} unit="mm" /> },
      ]}
    />
    <SpecColumns
      {...beat("design.weight")}
      label="Weight"
      cells={[
        { value: <Num value={spec.weight.s} at={b("design.weight").start + 8} unit="g" /> },
        { value: <Num value={spec.weight.i} at={b("design.weight").start + 16} unit="g" /> },
      ]}
    />
    <SpecColumns
      {...beat("design.frame")}
      label="Frame"
      valueSize={44}
      cells={[{ value: "Armor Aluminum" }, { value: "Aluminum unibody" }]}
    />
    <SpecColumns
      {...beat("display.size")}
      label="Screen size"
      same
      cells={[{ value: <>6.9<Unit>in</Unit></> }, { value: <>6.9<Unit>in</Unit></> }]}
    />
    <SpecColumns
      {...beat("display.resolution")}
      label="Resolution"
      valueSize={56}
      cells={[{ value: "3120 × 1440" }, { value: "2868 × 1320" }]}
    />
    <SpecColumns
      {...beat("display.brightness")}
      label="Peak brightness"
      cells={[
        { value: <NitsCount side="s" />, sub: "peak" },
        { value: <NitsCount side="i" />, sub: "outdoor" },
      ]}
    />
    <SpecColumns
      {...beat("display.refresh")}
      label="Refresh rate"
      same
      cells={[{ value: <>120<Unit>Hz</Unit></> }, { value: <>120<Unit>Hz</Unit></> }]}
    />
    <SpecColumns
      {...beat("perf.chip")}
      y={TEXT_Y + 40}
      valueSize={50}
      cells={[
        { value: <span style={{ whiteSpace: "normal", display: "block", lineHeight: 1.08 }}>Snapdragon<br />8 Elite Gen 5</span> },
        { value: "A20 Pro" },
      ]}
    />
    <SpecColumns
      {...beat("perf.ram")}
      label="RAM"
      cells={[
        { value: <>12–16<Unit>GB</Unit></>, sub: "16 GB with 1 TB" },
        { value: <>12<Unit>GB</Unit></> },
      ]}
    />
    <SpecColumns
      {...beat("camera.main")}
      label="Main camera"
      cells={[
        { value: <Num value={200} at={b("camera.main").start + 8} unit="MP" /> },
        { value: <Num value={48} at={b("camera.main").start + 16} unit="MP" /> },
      ]}
    />
    <ZoomBeat />
    <SpecColumns
      {...beat("camera.key")}
      valueSize={46}
      cells={[
        { value: "Two telephotos", tag: "Only" },
        { value: "Variable aperture", tag: "Only" },
      ]}
    />
    <PlaybackBeat />
    <SpecColumns
      {...beat("battery.charging")}
      label={<>Wired charging<ChargeClock /></>}
      cells={[
        { value: <ChargeCount side="s" />, sub: `in ${CHARGE_CLAIM.s.min} min`, extra: <Watts>60 W wired · 25 W wireless</Watts> },
        { value: <ChargeCount side="i" />, sub: `in ${CHARGE_CLAIM.i.min} min`, extra: <Watts>60 W adapter · 25 W MagSafe</Watts> },
      ]}
    />
    <SpecColumns {...beat("extras.pen")} valueSize={50} cells={[{ value: "S Pen", tag: "Only" }, { value: "Satellite SOS", tag: "Only" }]} />
    <SpecColumns
      {...beat("extras.privacy")}
      valueSize={46}
      cells={[{ value: "Privacy Display", tag: "Only" }, { value: "MagSafe magnets", tag: "Only" }]}
    />
    <SpecColumns {...beat("extras.video")} valueSize={50} cells={[{ value: "8K video", tag: "Only" }, { value: "ProRes RAW", tag: "Only" }]} />
    <SpecColumns
      {...beat("extras.sim")}
      label="Physical SIM"
      same
      cells={[{ value: "Yes" }, { value: "Yes", sub: "EU models" }]}
    />
    <PriceTable
      inAt={b("price").start + 40}
      out={b("price").end}
      y={300}
      headers={[names.s, names.i]}
      rows={priceRows}
      rowInterval={21}
      footer={["Current prices, Dec 2026", "Regular prices, before promotions"]}
    />
    <WhoLine id="who.samsung" question="S Pen and privacy?" answer={names.s} column={0} />
    <WhoLine id="who.iphone" question="Satellite and MagSafe?" answer={names.i} column={1} />
    <Outro
      inAt={b("outro").start}
      switchAt={b("outro").start + 62}
      out={b("outro").end}
      y={TEXT_Y + 30}
      question="Team Samsung or Team iPhone?"
      follow="Follow for more"
      source="Source: samsung.com, apple.com"
    />
    {showSafeZones ? <SafeZoneGuide /> : null}
  </AbsoluteFill>
);

/**
 * A quiet gradient behind the text block, so text stays readable when the
 * phones fill the frame in close-ups. It matches the background color.
 */
const ReadabilityShade: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `linear-gradient(to bottom, rgba(10,10,10,0) 0px, rgba(10,10,10,0) 1000px, rgba(10,10,10,0.86) 1180px, rgba(10,10,10,0.92) 1920px)`,
    }}
  />
);

/** Hook: names under each phone, then "The real differences". Loops into frame 0. */
const HookText: React.FC = () => {
  const frame = useCurrentFrame();
  const loop = b("loop");
  // In the pre-roll, play the hook's own timeline (negative frames).
  const f = frame >= loop.start ? frame - durationInFrames : frame;
  const switchAt = 90;
  const names1 = presence(f, -preroll, switchAt, { enter: preroll });
  const tag = presence(f, switchAt, b("hook").end);
  const col: React.CSSProperties = {
    width: GRID2.colWidth,
    textAlign: "center",
    color: KEYNOTE.colors.text,
    fontSize: 60,
    fontWeight: 700,
    letterSpacing: -1.6,
  };
  if (f > b("hook").end && frame < loop.start) return null;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: GRID2.left,
          top: TEXT_Y + 40,
          width: GRID2.width,
          display: "flex",
          gap: GRID2.gutter,
          alignItems: "center",
          fontFamily: FONT.family,
          opacity: names1.opacity,
          transform: `translateY(${names1.offset}px)`,
        }}
      >
        <div style={col}>{names.s}</div>
        <div style={col}>{names.i}</div>
        <div
          style={{
            position: "absolute",
            left: GRID2.width / 2 - 30,
            width: 60,
            textAlign: "center",
            color: KEYNOTE.colors.grey,
            fontSize: 30,
            fontWeight: 500,
          }}
        >
          vs
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: GRID2.left,
          top: TEXT_Y + 40,
          width: GRID2.width,
          textAlign: "center",
          color: KEYNOTE.colors.text,
          fontFamily: FONT.family,
          fontSize: KEYNOTE.size.title + 8,
          fontWeight: 700,
          letterSpacing: -2,
          opacity: tag.opacity,
          transform: `translateY(${tag.offset}px)`,
        }}
      >
        The real differences
      </div>
    </>
  );
};

/** Colors: swatches of every official finish, and the name of the one shown. */
const ColorsBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const c = b("design.colors");
  const lab = presence(frame, c.start, c.end);
  const idx = activeFinish(frame);
  // Name crossfade: dip around each switch.
  const dip = colorSwitches().reduce((m, at) => {
    const d = Math.abs(frame - at);
    return Math.min(m, d < 12 ? d / 12 : 1);
  }, 1);
  const cols = [
    { spec: s26Ultra, cycle: colorCycle.s },
    { spec: iphone18ProMax, cycle: colorCycle.i },
  ];
  return (
    <div style={{ position: "absolute", left: GRID2.left, top: TEXT_Y, width: GRID2.width, fontFamily: FONT.family }}>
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
        Colors
      </div>
      <div style={{ display: "flex", gap: GRID2.gutter, marginTop: 40 }}>
        {cols.map(({ spec: sp, cycle }, ci) => {
          const p = presence(frame, c.start + STAGGER * (ci + 1), c.end);
          const current = cycle[Math.min(idx, cycle.length - 1)];
          return (
            <div
              key={ci}
              style={{
                width: GRID2.colWidth,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                opacity: p.opacity,
                transform: `translateY(${p.offset}px)`,
              }}
            >
              <div style={{ display: "flex", gap: 16, height: 40, alignItems: "center" }}>
                {sp.finishes.map((f) => {
                  // Eased highlight: the ring moves between swatches over the
                  // same crossfade as the phone's finish, never jumps.
                  const a = finishWeight(frame, cycle, f.name);
                  return (
                    <div
                      key={f.name}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        background: f.body,
                        boxShadow: `0 0 0 ${1 + 2 * a}px rgba(255,255,255,${0.22 + 0.68 * a})`,
                        transform: `scale(${1 + 0.12 * a})`,
                      }}
                    />
                  );
                })}
              </div>
              <div
                style={{
                  marginTop: 34,
                  color: KEYNOTE.colors.text,
                  fontSize: 46,
                  fontWeight: 600,
                  letterSpacing: -0.8,
                  opacity: dip,
                  whiteSpace: "nowrap",
                }}
              >
                {current}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Zoom range on a log scale from 0.5x to 100x, as a range bar per phone. */
const ZoomBeat: React.FC = () => {
  const z = b("camera.zoom");
  const lo = Math.log(0.5);
  const hi = Math.log(100);
  const pos = (x: number) => (Math.log(x) - lo) / (hi - lo);
  const bar = (a: number, bb: number) => (
    <RangeBar inAt={z.start} out={z.end} width={GRID2.colWidth - 40} start={pos(a)} fraction={pos(bb)} />
  );
  return (
    <SpecColumns
      inAt={z.start}
      out={z.end}
      y={TEXT_Y}
      label="Zoom range"
      cells={[
        { value: "0.6–100x", extra: bar(0.6, 100) },
        { value: "0.5–40x", extra: bar(0.5, 40) },
      ]}
    />
  );
};

const PlaybackBeat: React.FC = () => {
  const p = b("battery.playback");
  const max = Math.max(spec.playback.s, spec.playback.i);
  return (
    <SpecColumns
      inAt={p.start}
      out={p.end}
      y={TEXT_Y}
      label="Video playback · maker claim"
      cells={[
        {
          value: <Num value={spec.playback.s} at={p.start + 8} unit="h" />,
          extra: <RangeBar inAt={p.start} out={p.end} width={GRID2.colWidth - 40} fraction={spec.playback.s / max} />,
        },
        {
          value: <Num value={spec.playback.i} at={p.start + 16} unit="h" />,
          extra: <RangeBar inAt={p.start} out={p.end} width={GRID2.colWidth - 40} fraction={spec.playback.i / max} />,
        },
      ]}
    />
  );
};

/** "Who should get which": the question centred, the answer in that phone's column. */
const WhoLine: React.FC<{ id: string; question: string; answer: string; column: 0 | 1 }> = ({ id, question, answer, column }) => {
  const frame = useCurrentFrame();
  const w = b(id);
  // The first line waits for the phones to arrive back in frame.
  const inAt = id === "who.samsung" ? w.start + 16 : w.start;
  const q = presence(frame, inAt, w.end);
  const a = presence(frame, inAt + STAGGER * 2, w.end);
  return (
    <div style={{ position: "absolute", left: GRID2.left, top: TEXT_Y + 10, width: GRID2.width, fontFamily: FONT.family }}>
      <div
        style={{
          textAlign: "center",
          color: KEYNOTE.colors.grey,
          fontSize: 46,
          fontWeight: 600,
          letterSpacing: -0.8,
          opacity: q.opacity,
          transform: `translateY(${q.offset}px)`,
        }}
      >
        {question}
      </div>
      <div style={{ display: "flex", gap: GRID2.gutter, marginTop: 30 }}>
        {[0, 1].map((ci) => (
          <div
            key={ci}
            style={{
              width: GRID2.colWidth,
              textAlign: "center",
              color: KEYNOTE.colors.text,
              fontSize: KEYNOTE.size.title,
              fontWeight: 700,
              letterSpacing: -1.6,
              opacity: ci === column ? a.opacity : 0,
              transform: `translateY(${a.offset}px)`,
            }}
          >
            {ci === column ? answer : ""}
          </div>
        ))}
      </div>
    </div>
  );
};

