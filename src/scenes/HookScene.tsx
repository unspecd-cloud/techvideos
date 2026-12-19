import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONT, SAFE_RECT, SPACE, TIMING, sec } from "../theme";
import { springAt } from "../lib/motion";
import { Hook } from "../components/Hook";
import { DeviceStage } from "../three/DeviceStage";
import { FloatingDevice } from "../three/Studio";
import { PhoneModel } from "../three/PhoneModel";
import type { Contender } from "../lib/demoData";

export const HookScene: React.FC<{ text: string; highlight: string[]; contenders: [Contender, Contender] }> = ({ text, highlight, contenders }) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).length;
  const vsAt = words * sec(TIMING.hook.wordStagger) + sec(0.15);
  const vs = springAt(frame, vsAt, "pop");
  const inA = springAt(frame, 4, "smooth");
  const inB = springAt(frame, 12, "smooth");
  const [a, b] = contenders;

  return (
    <AbsoluteFill>
      <DeviceStage top={640} height={1280} distance={7.6} cameraHeight={0.45} lookY={-0.1} floorY={-1.15}>
        <FloatingDevice position={[interpolate(inA, [0, 1], [-2.6, -0.72]), 0, 0]} rotationY={0.5 + (1 - inA) * 1.6} phase={0}>
          <PhoneModel {...a.phone} />
        </FloatingDevice>
        <FloatingDevice position={[interpolate(inB, [0, 1], [2.6, 0.72]), 0, -0.3]} rotationY={Math.PI - 0.55 - (1 - inB) * 1.6} phase={2.1}>
          <PhoneModel {...b.phone} />
        </FloatingDevice>
      </DeviceStage>

      <Hook text={text} highlight={highlight} centerY={SAFE_RECT.y + 245} />

      <div
        style={{
          position: "absolute",
          left: SAFE_RECT.x,
          width: SAFE_RECT.width,
          top: SAFE_RECT.y + 500,
          display: "flex",
          justifyContent: "center",
          opacity: vs,
          transform: `scale(${0.6 + 0.4 * vs})`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: SPACE.md,
            padding: `${SPACE.sm}px ${SPACE.lg}px`,
            borderRadius: 999,
            background: COLORS.panel,
            border: `1px solid ${COLORS.panelBorder}`,
            fontFamily: FONT.family,
            fontWeight: FONT.weight.headline,
            fontSize: FONT.size.label,
            letterSpacing: FONT.tracking.caps,
          }}
        >
          <span>{a.name}</span>
          <span style={{ color: COLORS.accent, fontWeight: FONT.weight.number }}>VS</span>
          <span>{b.name}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
