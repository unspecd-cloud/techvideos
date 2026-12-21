/**
 * Screen content rendered by Remotion and used as textures in Blender:
 *  - rear_clock.png / rear_wallpaper.png  (Xiaomi rear display, 976 x 596)
 *  - rear_charge.mp4                       (rear display during the battery section)
 *  - charge_xiaomi.mp4 / charge_iphone.mp4 (main screens during the battery section)
 * Charging UI sits on top of the dimmed official wallpaper; it is our own channel style,
 * not a copy of iOS or HyperOS: large percentage + thin accent progress ring.
 */
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import TL from "./timeline.json";
import { C, FPS, TYPE } from "./style";
import { fade } from "./anim";

const CH = TL.charging;
export const BATTERY_FRAMES = Math.round(
  (TL.sections.find((s) => s.id === "battery")!.end - TL.sections.find((s) => s.id === "battery")!.start) * FPS,
);

/** Charge level 0..1 at battery-section time t. Data-driven, so it advances linearly in time. */
export const chargeLevel = (t: number, phone: "xiaomi" | "iphone") => {
  const mins = phone === "xiaomi" ? CH.xiaomiMinutes : CH.iphoneMinutes;
  const dur = mins * CH.secondsPerChargeMinute;
  return Math.min(Math.max((t - CH.raceStart) / dur, 0), 1);
};

const uiIn = (t: number) => fade(t, CH.plugEnd, CH.plugEnd + TL.textIn);

const Ring: React.FC<{ size: number; stroke: number; level: number; opacity: number }> = ({
  size,
  stroke,
  level,
  opacity,
}) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} style={{ position: "absolute", opacity }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.track} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={C.accent}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * level} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
};

export const ChargeScreen: React.FC<{ phone: "xiaomi" | "iphone" }> = ({ phone }) => {
  const t = useCurrentFrame() / FPS;
  const k = uiIn(t);
  const level = chargeLevel(t, phone);
  const wp = staticFile(`wallpapers/${phone === "xiaomi" ? "xiaomi18promax" : "iphone18promax"}.png`);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={wp} style={{ width: "100%", height: "100%", objectFit: "cover", filter: `brightness(${1 - 0.5 * k})` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: k, transform: `translateY(${10 * (1 - k)}px)` }}>
        <div style={{ position: "relative", width: "62%", aspectRatio: "1", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Ring size={phone === "xiaomi" ? 374 : 409} stroke={7} level={level} opacity={1} />
          <div style={{ fontFamily: TYPE.family, color: "#fff", fontSize: 96, fontWeight: 700, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>
            {Math.floor(level * 100)}
            <span style={{ fontSize: 48, fontWeight: 500, opacity: 0.8 }}>%</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Rear display canvas. Lenses cover the left ~32 %, so content lives in the right part. */
const Rear: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", left: 330, right: 26, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {children}
    </div>
  </AbsoluteFill>
);

const Clock: React.FC = () => (
  <div style={{ fontFamily: TYPE.family, color: "#fff", textAlign: "center" }}>
    <div style={{ fontSize: 200, fontWeight: 500, letterSpacing: "-0.05em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>10:24</div>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginTop: 26, fontSize: 44, fontWeight: 500, color: C.dim }}>
      <svg width="58" height="28" viewBox="0 0 58 28">
        <rect x="1.5" y="1.5" width="49" height="25" rx="7" fill="none" stroke="rgba(255,255,255,0.56)" strokeWidth="3" />
        <rect x="6" y="6" width={40 * 0.86} height="16" rx="3.5" fill="#fff" />
        <rect x="53" y="9" width="4" height="10" rx="2" fill="rgba(255,255,255,0.56)" />
      </svg>
      86%
    </div>
  </div>
);

export const RearClock: React.FC = () => (
  <Rear>
    <Clock />
  </Rear>
);

/** Original wallpaper for the rear display (not the front one): moonlit ridges, edge to edge.
 *  The lenses cover the left third, so the moon sits on the right. */
export const RearWallpaper: React.FC = () => (
  <AbsoluteFill style={{ background: "#050b18" }}>
    <svg width="976" height="596" viewBox="0 0 976 596">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1a3a" />
          <stop offset="0.5" stopColor="#2c5688" />
          <stop offset="0.8" stopColor="#8fb4cf" />
        </linearGradient>
        <radialGradient id="halo">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        {[["r1", "#6d96b8", "#8fb4cf"], ["r2", "#3a658f", "#6b93b5"], ["r3", "#1c3f66", "#3d678f"], ["r4", "#081a33", "#1a3a5f"]].map(([id, a, b]) => (
          <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
      </defs>
      <rect width="976" height="596" fill="url(#sky)" />
      <circle cx="700" cy="190" r="210" fill="url(#halo)" />
      <circle cx="700" cy="190" r="62" fill="#f4f8fc" />
      <path fill="url(#r1)" d="M0 350 C120 300 210 330 320 345 C430 360 500 270 590 285 C690 300 740 350 830 325 C900 305 940 290 976 300 V596 H0Z" />
      <path fill="url(#r2)" d="M0 400 C110 420 220 350 350 375 C470 400 540 420 640 375 C730 335 800 350 976 400 V596 H0Z" />
      <path fill="url(#r3)" d="M0 470 C150 410 260 440 400 465 C540 490 640 460 750 430 C850 405 920 430 976 450 V596 H0Z" />
      <path fill="url(#r4)" d="M0 520 C160 500 300 530 450 525 C620 520 760 490 976 535 V596 H0Z" />
    </svg>
  </AbsoluteFill>
);

export const RearCharge: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const k = uiIn(t);
  const level = chargeLevel(t, "xiaomi");
  return (
    <Rear>
      <div style={{ position: "absolute", opacity: 1 - k }}>
        <Clock />
      </div>
      <div style={{ position: "absolute", opacity: k, display: "flex", alignItems: "center", gap: 48, transform: `translateY(${10 * (1 - k)}px)` }}>
        <div style={{ position: "relative", width: 300, height: 300 }}>
          <Ring size={300} stroke={10} level={level} opacity={1} />
        </div>
        <div style={{ fontFamily: TYPE.family, color: "#fff", fontSize: 150, fontWeight: 700, letterSpacing: "-0.05em", fontVariantNumeric: "tabular-nums" }}>
          {Math.floor(level * 100)}
          <span style={{ fontSize: 70, fontWeight: 500, opacity: 0.8 }}>%</span>
        </div>
      </div>
    </Rear>
  );
};

