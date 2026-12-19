import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { TransitionPresentation, TransitionPresentationComponentProps, TransitionTiming } from "@remotion/transitions";
import { COLORS, EASE, MOTION_BLUR, TIMING, VIDEO, sec } from "../theme";
import { DirectionalBlur, easingSlopeAt } from "./DirectionalBlur";

/**
 * SpecDrop transitions for <TransitionSeries>.
 *
 * Motion blur: these presentations are pure functions of the transition
 * progress, so wrapping the TransitionSeries in <MotionBlurWindows> (which
 * uses @remotion/motion-blur's CameraMotionBlur) re-samples them at sub-frame
 * offsets and produces real, physically correct motion blur.
 */

/** Bezier-eased timing – the series never moves linearly. */
export const bezierTiming = (durationInFrames: number, easing: (t: number) => number = EASE.whip): TransitionTiming => ({
  getDurationInFrames: () => durationInFrames,
  getProgress: ({ frame }) =>
    interpolate(frame, [0, durationInFrames], [0, 1], { easing, extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
});

type Dir = "left" | "right" | "up" | "down";
type P<T extends Record<string, unknown>> = TransitionPresentationComponentProps<T>;

/**
 * Streak length (as a gaussian deviation, px) for something travelling
 * `distance` px over the transition: speed × shutter time.
 */
const streak = (distance: number, p: number, easing: (t: number) => number, durationInFrames: number) => {
  const pxPerFrame = (distance * easingSlopeAt(easing, p)) / durationInFrames;
  return Math.min(90, pxPerFrame * (MOTION_BLUR.shutterAngle / 360) * 0.45);
};

/* ---------------- Whip pan ---------------- */

type WhipProps = { direction: Dir };
const WhipPan: React.FC<P<WhipProps>> = ({ children, presentationDirection, presentationProgress: p, passedProps, presentationDurationInFrames }) => {
  const horizontal = passedProps.direction === "left" || passedProps.direction === "right";
  const sign = passedProps.direction === "left" || passedProps.direction === "up" ? -1 : 1;
  const size = horizontal ? VIDEO.width : VIDEO.height;
  const travel = size * 1.15;
  const offset = presentationDirection === "exiting" ? p * travel * sign : (p - 1) * travel * sign;
  // A whip pan also slightly over-scales mid-move, like a real camera swing.
  const scale = 1 + Math.sin(p * Math.PI) * 0.06;
  const t = horizontal ? `translateX(${offset}px)` : `translateY(${offset}px)`;
  const blur = streak(travel, p, EASE.whip, presentationDurationInFrames);
  return (
    <AbsoluteFill style={{ transform: `${t} scale(${scale})` }}>
      <DirectionalBlur x={horizontal ? blur : 0} y={horizontal ? 0 : blur}>
        {children}
      </DirectionalBlur>
    </AbsoluteFill>
  );
};
export const whipPan = (direction: Dir = "left"): TransitionPresentation<WhipProps> => ({
  component: WhipPan,
  props: { direction },
});

/* ---------------- Zoom blur ---------------- */

type ZoomProps = Record<string, never>;
const ZoomBlur: React.FC<P<ZoomProps>> = ({ children, presentationDirection, presentationProgress: p }) => {
  // Blur peaks mid-transition, where the zoom is fastest.
  const zb = Math.sin(Math.PI * p) * 14;
  if (presentationDirection === "exiting") {
    const scale = interpolate(p, [0, 1], [1, 2.6], { easing: EASE.in });
    const opacity = interpolate(p, [0.35, 0.65], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return <AbsoluteFill style={{ transform: `scale(${scale})`, opacity, filter: `blur(${zb}px)` }}>{children}</AbsoluteFill>;
  }
  const scale = interpolate(p, [0, 1], [0.45, 1], { easing: EASE.out });
  const opacity = interpolate(p, [0.35, 0.65], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const flash = Math.max(0, 1 - Math.abs(p - 0.5) * 4);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${scale})`, opacity, filter: `blur(${zb}px)` }}>{children}</AbsoluteFill>
      <AbsoluteFill
        style={{
          opacity: flash * 0.55,
          background: `radial-gradient(circle at 50% 45%, ${COLORS.accentBright}, transparent 60%)`,
          mixBlendMode: "screen",
        }}
      />
    </AbsoluteFill>
  );
};
export const zoomBlur = (): TransitionPresentation<ZoomProps> => ({ component: ZoomBlur, props: {} });

/* ---------------- Slide ---------------- */

type SlideProps = { direction: Dir };
const Slide: React.FC<P<SlideProps>> = ({ children, presentationDirection, presentationProgress: p, passedProps, presentationDurationInFrames }) => {
  const horizontal = passedProps.direction === "left" || passedProps.direction === "right";
  const sign = passedProps.direction === "left" || passedProps.direction === "up" ? -1 : 1;
  const size = horizontal ? VIDEO.width : VIDEO.height;
  if (presentationDirection === "exiting") {
    // Old scene is pushed back (parallax) and dims.
    const off = p * size * 0.35 * sign;
    const t = horizontal ? `translateX(${off}px)` : `translateY(${off}px)`;
    return <AbsoluteFill style={{ transform: `${t} scale(${1 - p * 0.08})`, opacity: 1 - p * 0.7 }}>{children}</AbsoluteFill>;
  }
  const off = (p - 1) * size * sign;
  const t = horizontal ? `translateX(${off}px)` : `translateY(${off}px)`;
  const blur = streak(size, p, EASE.whip, presentationDurationInFrames);
  return (
    <AbsoluteFill style={{ transform: t }}>
      <DirectionalBlur x={horizontal ? blur : 0} y={horizontal ? 0 : blur}>
        {children}
      </DirectionalBlur>
    </AbsoluteFill>
  );
};
export const slide = (direction: Dir = "up"): TransitionPresentation<SlideProps> => ({
  component: Slide,
  props: { direction },
});

/* ---------------- Registry ---------------- */

export type TransitionKind = "whip" | "zoom" | "slide";

export const TRANSITIONS: Record<
  TransitionKind,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  { presentation: () => TransitionPresentation<any>; durationInFrames: number; easing: (t: number) => number }
> = {
  whip: { presentation: () => whipPan("left"), durationInFrames: sec(TIMING.transition.whip), easing: EASE.whip },
  zoom: { presentation: () => zoomBlur(), durationInFrames: sec(TIMING.transition.zoom), easing: EASE.inOut },
  slide: { presentation: () => slide("up"), durationInFrames: sec(TIMING.transition.slide), easing: EASE.whip },
};
