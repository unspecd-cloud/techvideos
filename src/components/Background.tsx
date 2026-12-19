import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { AMBIENT, COLORS, VIDEO } from "../theme";
import { drift } from "../lib/motion";

/**
 * Brand background: #0A0A0A with two slow-moving glows, a vignette and
 * floating particles. Always in motion, never distracting.
 */
export const Background: React.FC<{ intensity?: number; particles?: boolean; vignette?: boolean; color?: string }> = ({
  intensity = 1,
  particles = true,
  vignette = true,
  color = COLORS.bg,
}) => {
  const frame = useCurrentFrame();
  const P = AMBIENT.gradientPeriod;
  const ax = 30 + drift(frame, P, 18);
  const ay = 28 + drift(frame, P * 1.3, 10, 1);
  const bx = 70 + drift(frame, P * 0.9, 16, 2);
  const by = 76 + drift(frame, P * 1.1, 9, 3);

  return (
    <AbsoluteFill style={{ backgroundColor: color }}>
      {intensity > 0 ? (
      <AbsoluteFill
        style={{
          opacity: intensity,
          background: [
            `radial-gradient(60% 38% at ${ax}% ${ay}%, ${COLORS.bgGlowA}, transparent 70%)`,
            `radial-gradient(55% 35% at ${bx}% ${by}%, ${COLORS.bgGlowB}, transparent 70%)`,
          ].join(","),
        }}
      />
      ) : null}
      {particles ? <Particles /> : null}
      {vignette ? (
        <AbsoluteFill
          style={{
            background: "radial-gradient(120% 80% at 50% 45%, transparent 55%, rgba(0,0,0,0.65) 100%)",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** Deterministic floating dust. Each particle orbits on its own sine path. */
export const Particles: React.FC<{ count?: number; seed?: string; opacity?: number }> = ({
  count = AMBIENT.particleCount,
  seed = "specdrop",
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const particles = useMemo(
    () =>
      new Array(count).fill(0).map((_, i) => ({
        x: random(`${seed}-x-${i}`) * VIDEO.width,
        y: random(`${seed}-y-${i}`) * VIDEO.height,
        r: 1.2 + random(`${seed}-r-${i}`) * 3.2,
        period: 7 + random(`${seed}-p-${i}`) * 9,
        ampX: 20 + random(`${seed}-ax-${i}`) * 60,
        ampY: 40 + random(`${seed}-ay-${i}`) * 120,
        phase: random(`${seed}-ph-${i}`) * Math.PI * 2,
        blue: random(`${seed}-c-${i}`) > 0.6,
      })),
    [count, seed],
  );

  return (
    <svg width={VIDEO.width} height={VIDEO.height} style={{ position: "absolute", inset: 0, opacity }}>
      {particles.map((p, i) => {
        const x = p.x + drift(frame, p.period, p.ampX, p.phase);
        const y = p.y + drift(frame, p.period * 1.6, p.ampY, p.phase * 0.7);
        const tw = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(frame / 40 + p.phase));
        return <circle key={i} cx={x} cy={y} r={p.r} fill={p.blue ? COLORS.accentBright : "#ffffff"} opacity={tw * (p.blue ? 0.7 : 0.35)} />;
      })}
    </svg>
  );
};
