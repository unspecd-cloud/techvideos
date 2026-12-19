import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONT, SAFE_RECT, SPACE, TIMING, sec } from "../theme";
import { drift, easeBetween, springAt } from "../lib/motion";
import { DeviceStage } from "../three/DeviceStage";
import { FloatingDevice } from "../three/Studio";
import { PhoneModel } from "../three/PhoneModel";
import type { PhoneConfig } from "../three/types";
import { Hook } from "./Hook";
import { CountUp } from "./CountUp";

export type WinnerRevealProps = {
  winnerName: string;
  loserName: string;
  winnerPhone: PhoneConfig;
  loserPhone: PhoneConfig;
  winnerScore: number;
  loserScore: number;
  /** Which side the winner stands on during the suspense phase. */
  winnerSide?: "left" | "right";
  suspenseInFrames?: number;
};

/** Frames (relative to the scene) where the reveal hits – used for motion blur windows. */
export const winnerRevealImpactFrame = (suspenseInFrames = sec(TIMING.winner.suspense)) => suspenseInFrames;

const STAGE_TOP = 380;
const STAGE_H = 1080;

const Phones: React.FC<WinnerRevealProps & { suspense: number }> = ({ winnerPhone, loserPhone, suspense, winnerSide = "left" }) => {
  const frame = useCurrentFrame();
  const s = Math.min(1, frame / suspense);
  // Spotlight ping-pong that speeds up (chirp) – classic suspense.
  const chirp = Math.sin(Math.PI * 2 * (0.8 * s + 2.6 * s * s));
  const pre = frame < suspense;
  const hlW = pre ? Math.max(0, chirp) : 1;
  const hlL = pre ? Math.max(0, -chirp) : 0;

  const reveal = springAt(frame, suspense, "impact");
  const loserOut = easeBetween(frame, suspense, suspense + sec(0.45), EASE.in);
  const side = winnerSide === "left" ? -1 : 1;

  // Winner: flies from its side to centre, zooms toward camera, one spin.
  const wx = interpolate(reveal, [0, 1], [side * 0.85, 0]);
  const wz = interpolate(reveal, [0, 1], [-0.6, 0.6]);
  const wScale = interpolate(reveal, [0, 1], [0.82, 0.92]);
  const spin = (1 - reveal) * Math.PI * 2;
  const lx = side * -0.85 + side * -3.2 * loserOut;

  return (
    <>
      <FloatingDevice position={[wx, 0.05, wz]} rotationY={spin + (pre ? side * -0.35 : 0)} scale={wScale} phase={0}>
        <PhoneModel {...winnerPhone} highlight={hlW} screenGlow={0.6 + hlW * 0.7} />
      </FloatingDevice>
      {loserOut < 1 ? (
        <FloatingDevice position={[lx, 0.05 - loserOut * 0.8, -0.6]} rotationY={side * 0.35 + loserOut * 2} scale={0.82} phase={1.4}>
          <PhoneModel {...loserPhone} highlight={hlL} screenGlow={0.6 + hlL * 0.7} />
        </FloatingDevice>
      ) : null}
    </>
  );
};

/** Suspense build-up, then the winner zooms in through a light burst. */
export const WinnerReveal: React.FC<WinnerRevealProps> = (props) => {
  const { winnerName, winnerScore, loserScore, suspenseInFrames = sec(TIMING.winner.suspense) } = props;
  const frame = useCurrentFrame();
  const S = suspenseInFrames;

  const pushIn = easeBetween(frame, 0, S, EASE.inOut);
  const vignette = interpolate(pushIn, [0, 1], [0.2, 0.75]);
  const textOut = easeBetween(frame, S - 6, S + 8, EASE.in);
  const burst = easeBetween(frame, S, S + sec(TIMING.winner.burst), EASE.out);
  const flash = interpolate(frame, [S - 2, S + 2, S + 22], [0, 1, 0], {
    easing: EASE.out,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rays = springAt(frame, S, "impact");
  const label = springAt(frame, S + 10, "pop");
  const score = springAt(frame, S + 26, "snappy");
  const cta = springAt(frame, S + 70, "snappy");

  // Heartbeat on the suspense text, quickening towards the reveal.
  const beat = frame < S ? 1 + Math.max(0, Math.sin(Math.PI * 2 * (1.2 * (frame / S) + 1.8 * (frame / S) ** 2))) * 0.035 : 1;

  return (
    <AbsoluteFill>
      {/* Light rays behind the winner */}
      <AbsoluteFill
        style={{
          opacity: rays * (0.75 - burst * 0.25),
          transform: `scale(${0.3 + rays * 1.1}) rotate(${burst * 40 + drift(frame, 14, 8)}deg)`,
          background: `repeating-conic-gradient(from 0deg at 50% 46%, rgba(47,128,255,0.32) 0deg 5deg, transparent 5deg 18deg)`,
          WebkitMaskImage: "radial-gradient(circle at 50% 46%, black 0%, black 18%, transparent 58%)",
          maskImage: "radial-gradient(circle at 50% 46%, black 0%, black 18%, transparent 58%)",
        }}
      />
      <AbsoluteFill
        style={{
          opacity: rays,
          background: `radial-gradient(circle at 50% 46%, rgba(111,168,255,0.45), transparent 42%)`,
        }}
      />

      <DeviceStage top={STAGE_TOP} height={STAGE_H} distance={7.2} push={pushIn * 0.9} cameraHeight={0.3} floorY={-1.0}>
        <Phones {...props} suspense={S} />
      </DeviceStage>

      {/* Suspense vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          opacity: frame < S ? vignette : vignette * (1 - burst),
          background: "radial-gradient(70% 55% at 50% 50%, transparent 30%, rgba(0,0,0,0.95) 100%)",
        }}
      />

      {/* Build-up text */}
      {textOut < 1 ? (
        <AbsoluteFill style={{ opacity: 1 - textOut, transform: `scale(${(1 + textOut * 0.4) * beat})` }}>
          <Hook text="And the winner is" highlight={["winner"]} centerY={SAFE_RECT.y + 120} fontSize={80} />
          <Dots frame={frame} start={sec(1.05)} />
        </AbsoluteFill>
      ) : null}

      {/* Reveal */}
      {frame >= S ? (
        <>
          <div
            style={{
              position: "absolute",
              left: SAFE_RECT.x,
              width: SAFE_RECT.width,
              top: SAFE_RECT.y + 20,
              textAlign: "center",
              fontFamily: FONT.family,
              transform: `scale(${label})`,
              opacity: label,
            }}
          >
            <div
              style={{
                display: "inline-block",
                padding: `${SPACE.xs}px ${SPACE.md}px`,
                borderRadius: 12,
                background: COLORS.accent,
                boxShadow: `0 0 60px ${COLORS.accentGlow}`,
                fontWeight: FONT.weight.number,
                fontSize: FONT.size.small,
                letterSpacing: "0.2em",
              }}
            >
              WINNER
            </div>
          </div>
          <Hook text={winnerName} highlight={[winnerName.split(" ")[0]]} delay={S + 14} centerY={SAFE_RECT.y + 190} fontSize={128} />
          <div
            style={{
              position: "absolute",
              left: SAFE_RECT.x,
              width: SAFE_RECT.width,
              top: 1300,
              display: "flex",
              justifyContent: "center",
              alignItems: "baseline",
              gap: SPACE.md,
              fontFamily: FONT.family,
              fontWeight: FONT.weight.number,
              fontSize: 110,
              opacity: score,
              transform: `translateY(${(1 - score) * 50}px)`,
              textShadow: `0 0 40px ${COLORS.accentGlow}`,
            }}
          >
            <CountUp value={winnerScore} delay={S + 26} durationInFrames={sec(0.6)} style={{ color: COLORS.accentBright }} />
            <span style={{ color: COLORS.textFaint, fontSize: 80 }}>–</span>
            <CountUp value={loserScore} delay={S + 26} durationInFrames={sec(0.6)} />
          </div>
          <div
            style={{
              position: "absolute",
              left: SAFE_RECT.x,
              width: SAFE_RECT.width,
              top: 1440,
              textAlign: "center",
              fontFamily: FONT.family,
              fontWeight: FONT.weight.bold,
              fontSize: FONT.size.small,
              letterSpacing: FONT.tracking.caps,
              color: COLORS.textDim,
              opacity: cta,
              transform: `translateY(${(1 - cta) * 30}px)`,
            }}
          >
            FOLLOW FOR THE NEXT DROP
          </div>
        </>
      ) : null}

      {/* Light burst flash */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          opacity: flash,
          background: `radial-gradient(circle at 50% 46%, #ffffff 0%, ${COLORS.accentBright} 30%, transparent 75%)`,
          mixBlendMode: "screen",
        }}
      />
    </AbsoluteFill>
  );
};

const Dots: React.FC<{ frame: number; start: number }> = ({ frame, start }) => (
  <div
    style={{
      position: "absolute",
      left: SAFE_RECT.x,
      width: SAFE_RECT.width,
      top: SAFE_RECT.y + 230,
      display: "flex",
      justifyContent: "center",
      gap: 26,
    }}
  >
    {[0, 1, 2].map((i) => {
      const p = springAt(frame, start + i * sec(0.28), "pop");
      return (
        <span
          key={i}
          style={{
            width: 26,
            height: 26,
            borderRadius: 99,
            background: i === 2 ? COLORS.accent : COLORS.text,
            transform: `scale(${p})`,
            boxShadow: i === 2 ? `0 0 30px ${COLORS.accentGlow}` : "none",
          }}
        />
      );
    })}
  </div>
);
