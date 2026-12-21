/**
 * Xiaomi 18 Pro Max vs iPhone 18 Pro Max — final edit.
 * Phones: Blender PNG sequences (public/renders/<mode>/<shot>/<frame>.png, transparent).
 * Text, numbers, lines and tables: here. Two transition types only: a short dissolve
 * between phone shots, and the rise/fade of every text element.
 */
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import TL from "./timeline.json";
import { C, FPS, GRID, H, TYPE, W } from "./style";
import { countValue, fade, fmt, OnlyTag, Reveal, useT } from "./anim";
import { NAMES, PRICES, SPECS } from "./data";

export type XvIProps = { mode: "preview" | "final"; showSafeZones?: boolean };

const SEC = Object.fromEntries(TL.sections.map((s) => [s.id, s])) as Record<string, (typeof TL.sections)[number]>;
export const XVI_DURATION = Math.round(TL.sections[TL.sections.length - 1].end * FPS);
const len = (id: string) => SEC[id].end - SEC[id].start;
const f = (s: number) => Math.round(s * FPS);

/* ------------------------------------------------------------------ phone layers */
const ShotLayer: React.FC<{ id: string; mode: XvIProps["mode"] }> = ({ id, mode }) => {
  const local = useCurrentFrame();
  const start = f(SEC[id].start);
  const step = mode === "preview" ? 2 : 1;
  const g = start + local - (local % step);
  const t = local / FPS;
  const L = len(id);
  const fadeIn = id === "hook" ? 1 : fade(t, 0, TL.shotFade);
  const fadeOut = id === "outro" ? 1 : 1 - fade(t, L - TL.shotFade, L);
  const isStill = SEC[id].engine === "STILL";
  const src = isStill
    ? staticFile(`renders/${mode}/still/still.png`)
    : staticFile(`renders/${mode}/${id}/${String(g).padStart(6, "0")}.png`);
  // stills get a slow continuous push so something always moves
  const scale = isStill ? 1 + 0.035 * (t / L) : 1;
  return (
    <AbsoluteFill style={{ opacity: fadeIn * fadeOut }}>
      <Img
        src={src}
        style={{
          width: W,
          height: H,
          transform: `scale(${scale})`,
          transformOrigin: "50% 30%",
          // charging cables fade into the dark below the phones instead of running through the text
          ...(id === "battery" ? { WebkitMaskImage: "linear-gradient(to bottom, #000 0px, #000 1050px, transparent 1170px)", maskImage: "linear-gradient(to bottom, #000 0px, #000 1050px, transparent 1170px)" } : {}),
        }}
      />
      {/* calm bottom scrim so text stays readable over close-ups */}
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(7,7,7,0.75) 0px, rgba(7,7,7,0.6) 150px, rgba(7,7,7,0) 330px, rgba(7,7,7,0) 960px, rgba(7,7,7,0.82) 1180px, rgba(7,7,7,0.9) 1920px)" }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ layout primitives */
const Col: React.FC<{ i: 0 | 1; y: number; children: React.ReactNode; align?: "center" }> = ({ i, y, children }) => (
  <div style={{ position: "absolute", left: GRID.colX[i] - GRID.colW / 2, width: GRID.colW, top: y, textAlign: "center", fontFamily: TYPE.family, color: C.text }}>
    {children}
  </div>
);

const SectionLabel: React.FC<{ text: string; tOut: number; tIn?: number }> = ({ text, tOut, tIn = 0.3 }) => (
  <Reveal tIn={tIn} tOut={tOut} style={{ position: "absolute", top: GRID.sectionY, left: 0, width: W - 120, paddingLeft: 120, textAlign: "center", fontFamily: TYPE.family, color: C.dim, ...TYPE.section }}>
    {text}
  </Reveal>
);

const Names: React.FC<{ tIn: number; tOut: number; y?: number }> = ({ tIn, tOut, y = GRID.blockY }) => (
  <>
    {[0, 1].map((i) => (
      <Col key={i} i={i as 0 | 1} y={y}>
        <Reveal tIn={tIn} tOut={tOut} style={{ ...TYPE.name, color: C.dim }}>
          {NAMES[i]}
        </Reveal>
      </Col>
    ))}
  </>
);

/** A row of two values (one per column). Identical values are shown in grey. */
const Row: React.FC<{
  y: number;
  tIn: number;
  tOut: number;
  values: readonly [React.ReactNode, React.ReactNode];
  labels?: readonly [string, string] | string;
  same?: boolean;
  stagger?: number;
}> = ({ y, tIn, tOut, values, labels, same, stagger = 0 }) => (
  <>
    {[0, 1].map((i) => (
      <Col key={i} i={i as 0 | 1} y={y}>
        <Reveal tIn={tIn + i * stagger} tOut={tOut}>
          <div style={{ ...TYPE.value, color: same ? C.same : C.text }}>{values[i]}</div>
          {labels ? (
            <div style={{ ...TYPE.label, color: C.dim, marginTop: 4 }}>{typeof labels === "string" ? labels : labels[i]}</div>
          ) : null}
        </Reveal>
      </Col>
    ))}
  </>
);

/* ------------------------------------------------------------------ anchors from Blender */
type Anchors = { frames: Record<string, Record<string, [number, number]>> };
const useAnchors = (mode: XvIProps["mode"], shot: string) => {
  const [data, setData] = useState<Anchors | null>(null);
  const [handle] = useState(() => delayRender(`anchors ${shot}`));
  useEffect(() => {
    fetch(staticFile(`renders/${mode}/anchors/${shot}.json`))
      .then((r) => r.json())
      .then((j) => {
        setData(j);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle, mode, shot]);
  return data;
};

/* ------------------------------------------------------------------ sections */
const Hook: React.FC = () => {
  const L = len("hook");
  return (
    <>
      {/* names are already fully in at frame 0 (they enter at the end of the outro: seamless loop) */}
      <Reveal tIn={-1} tOut={L} style={{ position: "absolute", top: GRID.sectionY + 10, left: 0, width: W, fontFamily: TYPE.family }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ position: "absolute", left: GRID.colX[i] - GRID.colW / 2, width: GRID.colW, textAlign: "center", color: C.text, ...TYPE.hook }}>
            {NAMES[i]}
          </div>
        ))}
        <div style={{ position: "absolute", left: (GRID.colX[0] + GRID.colX[1]) / 2 - 40, width: 80, top: 64, textAlign: "center", color: C.dim, ...TYPE.label }}>
          vs
        </div>
      </Reveal>
      <Reveal tIn={0.3} tOut={L} style={{ position: "absolute", top: GRID.blockY + 20, left: 0, width: W - 120, paddingLeft: 120, textAlign: "center", fontFamily: TYPE.family, color: C.text, ...TYPE.line }}>
        One of these is overpriced
      </Reveal>
    </>
  );
};

const Design: React.FC<{ mode: XvIProps["mode"] }> = ({ mode }) => {
  const t = useT();
  const d = TL.design;
  const L = len("design");
  const out = L - TL.textOut;
  const anchors = useAnchors(mode, "design");
  const gFrame = f(SEC.design.start) + Math.floor(t * FPS);
  const step = mode === "preview" ? 2 : 1;
  const row = anchors?.frames[String(gFrame - (gFrame % step))];
  const k = fade(t, d.lineIn, d.lineIn + TL.textIn);
  const lineOut = 1 - fade(t, out, L);
  return (
    <>
      <SectionLabel text="Design" tOut={out} tIn={TL.textOut + 0.05} />
      {row
        ? (["xi", "ip"] as const).map((p) => {
            const a = row[`${p}_front`];
            const b = row[`${p}_back`];
            const y = Math.max(row[`${p}_bottom`][1], a[1]) + 46;
            const x0 = Math.min(a[0], b[0]);
            const x1 = Math.max(a[0], b[0]);
            const cx = (x0 + x1) / 2;
            const half = ((x1 - x0) / 2) * k;
            return (
              <svg key={p} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: lineOut }}>
                <line x1={cx - half} x2={cx + half} y1={y} y2={y} stroke={C.line} strokeWidth={2} />
                <line x1={cx - half} x2={cx - half} y1={y - 9} y2={y + 9} stroke={C.line} strokeWidth={2} opacity={k} />
                <line x1={cx + half} x2={cx + half} y1={y - 9} y2={y + 9} stroke={C.line} strokeWidth={2} opacity={k} />
                <line x1={x0} x2={x0} y1={a[1] - 10} y2={y} stroke={C.faint} strokeWidth={1} opacity={k} />
                <line x1={x1} x2={x1} y1={a[1] - 10} y2={y} stroke={C.faint} strokeWidth={1} opacity={k} />
              </svg>
            );
          })
        : null}
      <Names tIn={d.lineIn} tOut={out} y={GRID.blockY + 76} />
      <Row y={GRID.blockY + 120} tIn={d.lineIn} tOut={out} values={[`${fmt(SPECS.thickness[0], 2)} mm`, `${fmt(SPECS.thickness[1], 2)} mm`]} labels="Thickness" />
      <Row
        y={GRID.blockY + 120 + GRID.rowGap + 16}
        tIn={d.weightIn}
        tOut={out}
        values={[`${fmt(countValue(t, d.weightIn, d.countEnd, SPECS.weight[0]))} g`, `${fmt(countValue(t, d.weightIn, d.countEnd, SPECS.weight[1]))} g`]}
        labels="Weight"
      />
    </>
  );
};

const Display: React.FC = () => {
  const t = useT();
  const b = TL.brightness;
  const L = len("display");
  const out = L - TL.textOut;
  const y0 = GRID.blockY - 24;
  return (
    <>
      <SectionLabel text="Display" tOut={out} />
      <Names tIn={b.rowsIn[0]} tOut={b.rowsOut} y={y0} />
      <Row y={y0 + 44} tIn={b.rowsIn[0]} tOut={b.rowsOut} values={SPECS.size} same />
      <Row y={y0 + 144} tIn={b.rowsIn[1]} tOut={b.rowsOut} values={[<span style={{ fontSize: 50 }}>{SPECS.resolution[0]}</span>, <span style={{ fontSize: 50 }}>{SPECS.resolution[1]}</span>]} />
      <Row y={y0 + 244} tIn={b.rowsIn[2]} tOut={b.rowsOut} values={SPECS.refresh} same />
      <Names tIn={b.riseStart} tOut={out} y={y0} />
      <Row
        y={y0 + 44}
        tIn={b.riseStart}
        tOut={out}
        values={[
          `${fmt(countValue(t, b.riseStart, b.xiaomiRiseEnd, b.xiaomiNits))} nits`,
          `${fmt(countValue(t, b.riseStart, b.iphoneRiseEnd, b.iphoneNits))} nits`,
        ]}
        labels={SPECS.nitsLabel}
      />
    </>
  );
};

const Rear: React.FC = () => {
  const L = len("rear");
  const out = L - TL.textOut;
  return (
    <>
      <SectionLabel text="Rear display" tOut={out} />
      <Names tIn={1.6} tOut={out} y={GRID.blockY - 24} />
      <Col i={0} y={GRID.blockY + 24}>
        <Reveal tIn={1.6} tOut={out}>
          <OnlyTag />
          <div style={{ ...TYPE.line }}>{SPECS.rear.size}</div>
          <div style={{ ...TYPE.label, color: C.dim, marginTop: 8 }}>{SPECS.rear.detail}</div>
        </Reveal>
      </Col>
      <Col i={1} y={GRID.blockY + 24 + 52}>
        <Reveal tIn={2.0} tOut={out}>
          <div style={{ ...TYPE.line, color: C.same }}>No rear display</div>
        </Reveal>
      </Col>
    </>
  );
};

const Performance: React.FC = () => {
  const L = len("performance");
  const out = L - TL.textOut;
  const y = GRID.blockY + 76;
  return (
    <>
      <SectionLabel text="Performance" tOut={out} />
      {[0, 1].map((i) => {
        const t0 = i === 0 ? 0.6 : 3.0;
        return (
          <Col key={i} i={i as 0 | 1} y={y}>
            <Reveal tIn={t0} tOut={out} style={{ ...TYPE.name, color: C.dim }}>
              {NAMES[i]}
            </Reveal>
            <Reveal tIn={t0} tOut={out} style={{ ...TYPE.line, marginTop: 14, minHeight: 104 }}>
              {SPECS.chip[i]}
            </Reveal>
            <Reveal tIn={t0 + 0.4} tOut={out} style={{ ...TYPE.value, fontSize: 52, marginTop: 22 }}>
              {SPECS.ram[i]}
            </Reveal>
          </Col>
        );
      })}
    </>
  );
};

const Camera: React.FC = () => {
  const L = len("camera");
  const out = L - TL.textOut;
  const y = GRID.blockY - 24;
  return (
    <>
      <SectionLabel text="Camera" tOut={out} />
      {[0, 1].map((i) => {
        const t0 = i === 0 ? 0.6 : 4.3;
        return (
          <Col key={i} i={i as 0 | 1} y={y}>
            <Reveal tIn={t0} tOut={out} style={{ ...TYPE.name, color: C.dim }}>
              {NAMES[i]}
            </Reveal>
            <Reveal tIn={t0} tOut={out} style={{ ...TYPE.value, marginTop: 14 }}>
              {SPECS.mainCam[i]}
            </Reveal>
            <Reveal tIn={t0 + 0.4} tOut={out} style={{ marginTop: 20 }}>
              <div style={{ ...TYPE.value, fontSize: 52 }}>{SPECS.zoom[i]}</div>
              <div style={{ ...TYPE.label, color: C.dim, marginTop: 4 }}>{SPECS.zoomLabel[i]}</div>
            </Reveal>
          </Col>
        );
      })}
    </>
  );
};

const Battery: React.FC = () => {
  const t = useT();
  const c = TL.charging;
  const L = len("battery");
  const out = L - TL.textOut;
  const y = GRID.blockY - 24;
  return (
    <>
      <SectionLabel text="Battery and charging" tOut={out} />
      <Names tIn={c.capacityIn} tOut={out} y={y} />
      <Row
        y={y + 44}
        tIn={c.capacityIn}
        tOut={out}
        values={[`${fmt(countValue(t, c.capacityIn, c.capacityCountEnd, SPECS.mah[0]))} mAh`, `${fmt(countValue(t, c.capacityIn, c.capacityCountEnd, SPECS.mah[1]))} mAh`]}
      />
      <Row y={y + 136} tIn={c.labelsIn} tOut={out} values={[<span style={{ ...TYPE.row, fontWeight: 700 }}>{SPECS.wired[0]}</span>, <span style={{ ...TYPE.row, fontWeight: 700 }}>{SPECS.wired[1]}</span>]} />
      <Row y={y + 136 + 66} tIn={c.labelsIn + 0.4} tOut={out} values={[<span style={{ ...TYPE.row, color: C.dim }}>{SPECS.wireless[0]}</span>, <span style={{ ...TYPE.row, color: C.dim }}>{SPECS.wireless[1]}</span>]} />
      <Row
        y={y + 136 + 2 * 66}
        tIn={c.raceStart + c.iphoneMinutes * c.secondsPerChargeMinute + 0.2}
        tOut={out}
        values={[<span style={{ ...TYPE.row, color: C.accent, fontWeight: 700 }}>{SPECS.full[0]}</span>, <span style={{ ...TYPE.row, color: C.accent, fontWeight: 700 }}>{SPECS.full[1]}</span>]}
      />
    </>
  );
};

const Extras: React.FC = () => {
  const L = len("extras");
  const out = L - TL.textOut;
  return (
    <>
      <SectionLabel text="Only on one" tOut={out} />
      <Names tIn={0.8} tOut={out} y={GRID.blockY - 24} />
      {[0, 1].map((i) => (
        <Col key={i} i={i as 0 | 1} y={GRID.blockY + 24}>
          <Reveal tIn={i === 0 ? 0.8 : 3.2} tOut={out}>
            <OnlyTag />
            <div style={{ ...TYPE.line }}>{SPECS.only[i]}</div>
          </Reveal>
        </Col>
      ))}
    </>
  );
};

const Price: React.FC = () => {
  const L = len("price");
  const out = L - TL.textOut;
  const y0 = 905;
  const rowH = 86;
  const rows = Math.max(PRICES.xiaomi.length, PRICES.iphone.length);
  return (
    <>
      <SectionLabel text="Storage and price" tOut={out} />
      <Names tIn={0.3} tOut={out} y={y0 - 70} />
      <Col i={0} y={y0 - 30}>
        <Reveal tIn={0.3} tOut={out} style={{ ...TYPE.label, fontSize: 24, color: C.same }}>
          {PRICES.xiaomiNote}
        </Reveal>
      </Col>
      {Array.from({ length: rows }).map((_, r) =>
        [PRICES.xiaomi, PRICES.iphone].map((list, i) =>
          list[r] ? (
            <Col key={`${r}-${i}`} i={i as 0 | 1} y={y0 + 30 + r * rowH}>
              <Reveal tIn={0.7 + r * 0.4} tOut={out}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: `1px solid ${C.track}`, paddingTop: 22, ...TYPE.row }}>
                  <span style={{ color: C.dim }}>{list[r].storage}</span>
                  <span style={{ fontWeight: 700 }}>{list[r].price}</span>
                </div>
              </Reveal>
            </Col>
          ) : null,
        ),
      )}
      <Reveal tIn={0.7 + rows * 0.4} tOut={out} style={{ position: "absolute", top: y0 + 40 + rows * rowH + 24, left: 0, width: W - 120, paddingLeft: 120, textAlign: "center", fontFamily: TYPE.family, color: C.dim, ...TYPE.label, fontSize: 24 }}>
        {PRICES.label}
      </Reveal>
    </>
  );
};

const Who: React.FC = () => {
  const L = len("who");
  const out = L - TL.textOut;
  return (
    <>
      <SectionLabel text="Who should get which" tOut={out} />
      <Names tIn={0.4} tOut={out} y={960} />
      {[0, 1].map((i) => (
        <Col key={i} i={i as 0 | 1} y={1010}>
          <Reveal tIn={i === 0 ? 0.4 : 0.8} tOut={out} style={{ ...TYPE.line, padding: "0 18px" }}>
            {SPECS.who[i]}
          </Reveal>
        </Col>
      ))}
    </>
  );
};

const Outro: React.FC = () => {
  const L = len("outro");
  // texts out, then the hook names enter so the last frame equals frame 0
  const out = L - 2 * TL.textIn;
  return (
    <>
      <Reveal tIn={0} tOut={out} style={{ position: "absolute", top: GRID.blockY - 10, left: 0, width: W - 120, paddingLeft: 120, textAlign: "center", fontFamily: TYPE.family, color: C.text }}>
        <div style={{ ...TYPE.line, fontSize: 56 }}>Xiaomi or iPhone?</div>
        <div style={{ ...TYPE.label, color: C.dim, marginTop: 18, fontSize: 34 }}>Follow for more</div>
        <div style={{ ...TYPE.label, color: C.faint, marginTop: 30, fontSize: 22 }}>Source: mi.com, apple.com</div>
      </Reveal>
      <Reveal tIn={L - TL.textIn - 1 / FPS} tOut={L + 10} style={{ position: "absolute", top: GRID.sectionY + 10, left: 0, width: W, fontFamily: TYPE.family }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ position: "absolute", left: GRID.colX[i] - GRID.colW / 2, width: GRID.colW, textAlign: "center", color: C.text, ...TYPE.hook }}>
            {NAMES[i]}
          </div>
        ))}
        <div style={{ position: "absolute", left: (GRID.colX[0] + GRID.colX[1]) / 2 - 40, width: 80, top: 64, textAlign: "center", color: C.dim, ...TYPE.label }}>
          vs
        </div>
      </Reveal>
    </>
  );
};

const SafeZones: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 150, background: "rgba(255,0,0,0.25)" }} />
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 400, background: "rgba(255,0,0,0.25)" }} />
    <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: 120, background: "rgba(255,0,0,0.25)" }} />
  </AbsoluteFill>
);

const OVERLAYS: Record<string, React.FC<{ mode: XvIProps["mode"] }>> = {
  hook: Hook, design: Design, display: Display, rear: Rear, performance: Performance, camera: Camera,
  battery: Battery, extras: Extras, price: Price, who: Who, outro: Outro,
};

export const XiaomiVsIphone: React.FC<XvIProps> = ({ mode, showSafeZones }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 55% at 50% 42%, #151515 0%, ${C.bg} 70%)` }}>
    {TL.sections.map((s) => (
      <Sequence key={s.id} from={f(s.start)} durationInFrames={f(s.end) - f(s.start)} name={s.id}>
        <ShotLayer id={s.id} mode={mode} />
      </Sequence>
    ))}
    {TL.sections.map((s) => {
      const O = OVERLAYS[s.id];
      // overlays may run 0.4 s past the section end for their exit animation
      return (
        <Sequence key={`t-${s.id}`} from={f(s.start)} durationInFrames={f(s.end) - f(s.start) + f(TL.textOut)} name={`text ${s.id}`}>
          <O mode={mode} />
        </Sequence>
      );
    })}
    {showSafeZones ? <SafeZones /> : null}
  </AbsoluteFill>
);

