import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { LAYOUT, SAFE_RECT, SPACE, TIMING, sec } from "../theme";
import { easeBetween, springAt } from "../lib/motion";
import { RoundTitle } from "../components/RoundTitle";
import { SpecBar } from "../components/SpecBar";
import { DeviceStage } from "../three/DeviceStage";
import { FloatingDevice } from "../three/Studio";
import { PhoneModel } from "../three/PhoneModel";
import { type Contender, type Round, roundWinner } from "../lib/demoData";

export type RoundSceneProps = {
  index: number;
  total: number;
  round: Round;
  contenders: [Contender, Contender];
  /** Show the devices from the back (e.g. camera rounds). */
  view?: "front" | "back";
};

export const RoundScene: React.FC<RoundSceneProps> = ({ index, total, round, contenders, view = "front" }) => {
  const frame = useCurrentFrame();
  const winner = roundWinner(round);
  const T = TIMING.round;
  const barsStart = sec(T.barsStart);
  const hlAt = sec(T.winnerHighlight);
  const lift = springAt(frame, hlAt, "pop");
  const enter = springAt(frame, 0, "smooth");
  const max = Math.max(round.a, round.b) * 1.08;
  const base = view === "back" ? Math.PI : 0;
  const turn = easeBetween(frame, hlAt - 6, hlAt + 24);

  return (
    <AbsoluteFill>
      <DeviceStage top={LAYOUT.stageTop} height={LAYOUT.stageHeight} distance={6.1} cameraHeight={0.3} floorY={-1.08}>
        {contenders.map((c, i) => {
          const isW = c.id === winner;
          const side = i === 0 ? -1 : 1;
          const y = isW ? lift * 0.14 : -lift * 0.04;
          return (
            <FloatingDevice
              key={c.id}
              position={[side * interpolate(enter, [0, 1], [1.7, 0.95]), 0.02 + y, isW ? turn * 0.35 : 0]}
              rotationY={base + side * -0.45 + (isW ? turn * side * 0.45 : 0)}
              scale={0.95}
              phase={i * 2.3 + index}
            >
              <PhoneModel {...c.phone} highlight={isW ? lift : 0} screenGlow={isW ? 1 : 1 - turn * 0.5} />
            </FloatingDevice>
          );
        })}
      </DeviceStage>

      <RoundTitle round={index + 1} total={total} title={round.category} />

      <div
        style={{
          position: "absolute",
          left: SAFE_RECT.x,
          top: LAYOUT.barsTop,
          width: SAFE_RECT.width,
          display: "flex",
          flexDirection: "column",
          gap: SPACE.barGap,
        }}
      >
        {contenders.map((c, i) => (
          <SpecBar
            key={c.id}
            label={c.name}
            value={c.id === "a" ? round.a : round.b}
            max={max}
            unit={round.unit}
            decimals={round.decimals}
            winner={c.id === winner}
            delay={barsStart + i * sec(T.barStagger)}
            highlightAt={hlAt}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
