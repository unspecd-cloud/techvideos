import React from "react";
import { AbsoluteFill } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { MOTION_BLUR, TIMING, sec } from "./theme";
import { Background } from "./components/Background";
import { ScoreBoard, type ScoreEvent } from "./components/ScoreBoard";
import { WinnerReveal, winnerRevealImpactFrame } from "./components/WinnerReveal";
import { SafeZoneGuide } from "./components/SafeZoneGuide";
import { HookScene } from "./scenes/HookScene";
import { RoundScene } from "./scenes/RoundScene";
import { TRANSITIONS, bezierTiming, type TransitionKind } from "./transitions";
import { MotionBlurWindows, type FrameWindow } from "./transitions/MotionBlurWindows";
import { CONTENDERS, ROUNDS, roundWinner } from "./lib/demoData";

export type DemoProps = {
  showSafeZones: boolean;
};

/* ------------------------------------------------------------------ */
/* Timeline – computed once, shared by the series, scoreboard and blur */
/* ------------------------------------------------------------------ */

type SceneDef = { key: string; duration: number; render: () => React.ReactNode };

const HOOK_TEXT = "Which flagship ACTUALLY wins?";

const score = ROUNDS.reduce(
  (acc, r) => {
    acc[roundWinner(r)]++;
    return acc;
  },
  { a: 0, b: 0 },
);
const champion = score.a >= score.b ? CONTENDERS[0] : CONTENDERS[1];
const runnerUp = champion === CONTENDERS[0] ? CONTENDERS[1] : CONTENDERS[0];

const scenes: SceneDef[] = [
  {
    key: "hook",
    duration: sec(TIMING.hook.duration),
    render: () => <HookScene text={HOOK_TEXT} highlight={["ACTUALLY"]} contenders={CONTENDERS} />,
  },
  ...ROUNDS.map<SceneDef>((round, i) => ({
    key: `round-${i}`,
    duration: sec(TIMING.round.duration),
    render: () => (
      <RoundScene
        index={i}
        total={ROUNDS.length}
        round={round}
        contenders={CONTENDERS}
        view={round.category.toLowerCase().includes("camera") ? "back" : "front"}
      />
    ),
  })),
  {
    key: "winner",
    duration: sec(TIMING.winner.duration),
    render: () => (
      <WinnerReveal
        winnerName={champion.name}
        loserName={runnerUp.name}
        winnerPhone={champion.phone}
        loserPhone={runnerUp.phone}
        winnerScore={Math.max(score.a, score.b)}
        loserScore={Math.min(score.a, score.b)}
        winnerSide={champion.id === "a" ? "left" : "right"}
      />
    ),
  },
];

// Every cut gets a transition – no hard cuts.
const transitionCycle: TransitionKind[] = ["whip", "zoom", "slide"];
const transitions = scenes.slice(1).map((_, i) => TRANSITIONS[transitionCycle[i % transitionCycle.length]]);

const starts: number[] = [];
scenes.forEach((s, i) => {
  starts.push(i === 0 ? 0 : starts[i - 1] + scenes[i - 1].duration - transitions[i - 1].durationInFrames);
});

export const DEMO_DURATION = starts[starts.length - 1] + scenes[scenes.length - 1].duration;

const blurWindows: FrameWindow[] = [
  ...transitions.map<FrameWindow>((t, i) => [starts[i + 1], starts[i + 1] + t.durationInFrames]),
  // Winner zoom + spin.
  [starts[scenes.length - 1] + winnerRevealImpactFrame() - 2, starts[scenes.length - 1] + winnerRevealImpactFrame() + sec(0.55), MOTION_BLUR.revealSamples],
];

const scoreEvents: ScoreEvent[] = ROUNDS.map((r, i) => ({
  frame: starts[i + 1] + sec(TIMING.round.scoreUpdate),
  winner: roundWinner(r),
}));

/* ------------------------------------------------------------------ */

export const Demo: React.FC<DemoProps> = ({ showSafeZones }) => (
  <AbsoluteFill>
    <Background />

    <MotionBlurWindows windows={blurWindows}>
      <TransitionSeries>
        {scenes.flatMap((s, i) => {
          const nodes: React.ReactNode[] = [
            <TransitionSeries.Sequence key={s.key} durationInFrames={s.duration}>
              {s.render()}
            </TransitionSeries.Sequence>,
          ];
          const t = transitions[i];
          if (t) {
            nodes.push(
              <TransitionSeries.Transition
                key={`${s.key}-t`}
                presentation={t.presentation()}
                timing={bezierTiming(t.durationInFrames, t.easing)}
              />,
            );
          }
          return nodes;
        })}
      </TransitionSeries>
    </MotionBlurWindows>

    {/* HUD: persistent across rounds so the tally visibly updates */}
    <ScoreBoard
      nameA={CONTENDERS[0].name}
      nameB={CONTENDERS[1].name}
      events={scoreEvents}
      showFrom={starts[1] + sec(0.1)}
      hideFrom={starts[scenes.length - 1]}
    />

    {showSafeZones ? <SafeZoneGuide /> : null}
  </AbsoluteFill>
);
