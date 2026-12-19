import React, { useId } from "react";

/**
 * Velocity-based directional blur (SVG feGaussianBlur with separate X/Y
 * deviation). Used by transitions to smear the motion between the
 * @remotion/motion-blur sub-frame samples, so fast moves read as streaks
 * instead of discrete ghost copies.
 */
export const DirectionalBlur: React.FC<{ children: React.ReactNode; x?: number; y?: number; style?: React.CSSProperties }> = ({
  children,
  x = 0,
  y = 0,
  style,
}) => {
  const id = useId().replace(/:/g, "");
  const active = x > 0.3 || y > 0.3;
  return (
    <div style={{ position: "absolute", inset: 0, filter: active ? `url(#db-${id})` : undefined, ...style }}>
      {active ? (
        <svg width="0" height="0" style={{ position: "absolute" }}>
          <filter id={`db-${id}`} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={`${x.toFixed(2)} ${y.toFixed(2)}`} edgeMode="none" />
          </filter>
        </svg>
      ) : null}
      {children}
    </div>
  );
};

/**
 * d(easing)/dt at the point where easing(t) = progress (found by bisection).
 * Lets a presentation know its own speed from progress alone.
 */
export const easingSlopeAt = (easing: (t: number) => number, progress: number): number => {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (easing(mid) < progress) lo = mid;
    else hi = mid;
  }
  const t = (lo + hi) / 2;
  const h = 1e-3;
  return (easing(Math.min(1, t + h)) - easing(Math.max(0, t - h))) / (Math.min(1, t + h) - Math.max(0, t - h));
};
