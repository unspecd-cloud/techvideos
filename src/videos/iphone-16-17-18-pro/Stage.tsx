import React from "react";
import { useCurrentFrame } from "remotion";
import { DeviceStage, type CameraPose } from "../../three/DeviceStage";
import { ContactShadow } from "../../three/Studio";
import { PhoneModel, UNITS_PER_MM } from "../../three/PhoneModel";
import { VIDEO } from "../../theme";
import { GENS } from "./data";
import { BEATS as B, TOTAL, evalKeys, lerpVec, type Key } from "./timeline";

/** Phone centres along X (world units). */
export const PHONE_X = [-1.2, 0, 1.2] as const;
const FLOOR_Y = -1.27;
const PI = Math.PI;

type Pose = { p: [number, number, number]; t: [number, number, number] };
const pose = (p: [number, number, number], t: [number, number, number]): Pose => ({ p, t });

// Wide row: phones line up with the three text columns.
const ROW = pose([0, 0.2, 16.7], [0, -0.92, 0]);
const ROW_L = pose([-0.25, 0.24, 16.5], [-0.05, -0.92, 0]);
const ROW_R = pose([0.25, 0.18, 16.5], [0.05, -0.92, 0]);
// Close moves.
const HOOK_B = pose([0.95, 0.98, 5.4], [1.2, 0.5, 0]);
const HOOK_CTRL = pose([-2.4, 1.0, 5.6], [-1.3, 0.5, 0]);
const closeOn = (x: number, push = 0): Pose => pose([x - 0.3 + push * 0.1, 0.98 - push * 0.03, 4.6 - push * 0.3], [x + 0.08, 0.55, 0]);
const JUMP = pose([-0.6, 0.3, 13.2], [-0.6, -0.12, 0]);
const JUMP2 = pose([-0.55, 0.32, 12.6], [-0.58, -0.1, 0]);
const upOn = (x: number, push = 0): Pose => pose([x, 0.4, 11.2 - push * 0.4], [x, -0.02, 0]);

const T0 = B.hookB.from; // keys start here and wrap after TOTAL

const camKeys: Key<Pose>[] = [
  { t: T0, v: HOOK_B },
  { t: B.hookB.to, v: ROW },
  { t: B.names.to, v: ROW_L },
  { t: B.weight.to, v: ROW_R },
  { t: B.thickness.to, v: ROW },
  { t: B.frame.to, v: ROW_L },
  { t: B.chipClose.from + 1.0, v: closeOn(PHONE_X[2]) },
  { t: B.chipClose.to, v: closeOn(PHONE_X[2], 1) },
  { t: B.chips.from + 0.9, v: ROW },
  { t: B.gpu.from, v: ROW_R },
  { t: B.gpu.to, v: ROW_L },
  { t: B.cam16.from + 1.25, v: closeOn(PHONE_X[0]) },
  { t: B.cam16.to, v: closeOn(PHONE_X[0], 1) },
  { t: B.cam17.from + 1.25, v: closeOn(PHONE_X[1]) },
  { t: B.cam17.to, v: closeOn(PHONE_X[1], 1) },
  { t: B.cam18.from + 1.25, v: closeOn(PHONE_X[2]) },
  { t: B.cam18.to, v: closeOn(PHONE_X[2], 1) },
  { t: B.battery.from + 0.8, v: ROW },
  { t: B.battery.to, v: ROW_R },
  { t: B.size.to, v: ROW_L },
  { t: B.brightness.to, v: ROW_R },
  { t: B.refresh.to, v: ROW },
  { t: B.price.to, v: ROW_L },
  { t: B.jump1.from + 0.8, v: JUMP },
  { t: B.jump2.to, v: JUMP2 },
  { t: B.up16.from + 0.8, v: upOn(PHONE_X[0]) },
  { t: B.up16.to, v: upOn(PHONE_X[0], 1) },
  { t: B.up17.from + 0.8, v: upOn(PHONE_X[1]) },
  { t: B.up17.to, v: upOn(PHONE_X[1], 1) },
  { t: B.question.from + 0.8, v: ROW },
  { t: B.loop.from, v: ROW_R },
  // Loop return is handled as a curve (see cameraAt), ends back at HOOK_B.
  { t: T0 + TOTAL, v: HOOK_B },
];

const mixPose = (a: Pose, b: Pose, u: number): Pose => ({
  p: lerpVec(a.p, b.p, u) as Pose["p"],
  t: lerpVec(a.t, b.t, u) as Pose["t"],
});

const quad = (a: number[], c: number[], b: number[], u: number) => a.map((x, i) => (1 - u) * (1 - u) * x + 2 * (1 - u) * u * c[i] + u * u * b[i]);

/** Camera at time t (s). The loop segment curves past the 16 Pro so frame 0 is a lateral move. */
const cameraAt = (t: number): CameraPose => {
  let tt = t;
  if (tt < T0) tt += TOTAL;
  let v: Pose;
  if (tt >= B.loop.from) {
    const u = evalKeys([{ t: B.loop.from, v: 0 }, { t: T0 + TOTAL, v: 1 }], tt, (a, b, w) => a + (b - a) * w);
    v = {
      p: quad(ROW_R.p, HOOK_CTRL.p, HOOK_B.p, u) as Pose["p"],
      t: quad(ROW_R.t, HOOK_CTRL.t, HOOK_B.t, u) as Pose["t"],
    };
  } else {
    v = evalKeys(camKeys, tt, mixPose);
  }
  // Constant, very slow orbit drift on top of the keys so the camera never
  // fully stops at a keyframe. Periods divide TOTAL, so the loop stays seamless.
  const dist = Math.hypot(v.p[0] - v.t[0], v.p[1] - v.t[1], v.p[2] - v.t[2]);
  const a = 0.011 * dist;
  const w = (2 * Math.PI) / TOTAL;
  const position: Pose["p"] = [
    v.p[0] + a * Math.sin(w * 6 * t),
    v.p[1] + a * 0.45 * Math.sin(w * 5 * t + 1.1),
    v.p[2] + a * 0.5 * Math.cos(w * 4 * t),
  ];
  return { position, target: v.t, fov: 26 };
};

/* ---------------- Phone poses ---------------- */

const rotKeys: Key<number>[] = [
  { t: T0, v: PI - 0.42 },
  { t: B.hookB.to, v: PI - 0.5 },
  { t: B.names.to, v: PI + 0.35 },
  { t: B.weight.to, v: PI + 0.05 },
  { t: B.thickness.to, v: PI / 2 + 0.3 },
  { t: B.frame.to, v: PI - 0.75 },
  { t: B.chipClose.from + 1.0, v: PI - 0.14 },
  { t: B.chipClose.to, v: PI - 0.08 },
  { t: B.chips.to, v: PI - 0.3 },
  { t: B.gpu.to, v: PI - 0.36 },
  { t: B.cam16.from + 1.25, v: PI - 0.28 },
  { t: B.cam18.to, v: PI - 0.2 },
  { t: B.battery.from + 1.2, v: 0.3 },
  { t: B.battery.to, v: 0.1 },
  { t: B.size.to, v: -0.1 },
  { t: B.brightness.to, v: 0.08 },
  { t: B.refresh.to, v: -0.05 },
  { t: B.price.to, v: 0.2 },
  { t: B.jump1.from + 1.0, v: PI - 0.5 },
  { t: B.jump2.to, v: PI - 0.4 },
  { t: B.up17.to, v: PI - 0.3 },
  { t: B.question.from + 1.0, v: 0.3 },
  { t: B.loop.from, v: 0.15 },
  { t: T0 + TOTAL, v: PI - 0.42 },
];

/** The 18 Pro steps back while the video talks about 16 → 17. */
const push18Keys: Key<number>[] = [
  { t: T0, v: 0 },
  { t: B.price.to, v: 0 },
  { t: B.jump1.from + 1.0, v: 1 },
  { t: B.up17.to, v: 1 },
  { t: B.question.from + 1.0, v: 0 },
  { t: T0 + TOTAL, v: 0 },
];

/** Screen brightness: 17 Pro and 18 Pro brighten during the peak-brightness beat (3000 vs 2000 nits). */
const brightKeys: Key<number>[] = [
  { t: T0, v: 0 },
  { t: B.brightness.from + 0.2, v: 0 },
  { t: B.brightness.from + 1.0, v: 1 },
  { t: B.brightness.to - 0.2, v: 1 },
  { t: B.refresh.from + 0.8, v: 0 },
  { t: T0 + TOTAL, v: 0 },
];

const num = (a: number, b: number, u: number) => a + (b - a) * u;

export const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / VIDEO.fps;
  const push18 = evalKeys(push18Keys, t, num);
  const bright = evalKeys(brightKeys, t, num);
  // Each phone turns a touch later than its left neighbour: reads as one calm wave.
  const rotFor = (i: number) => evalKeys(rotKeys, t - i * 0.06, num);

  return (
    <DeviceStage pose={cameraAt(t)} viewOffsetX={28} tone="neutral" floorPool floorY={FLOOR_Y}>
      {GENS.map((g, i) => {
        const h = (g.model.dimensionsMm?.height ?? 150) * UNITS_PER_MM;
        const x = PHONE_X[i] + (i === 2 ? push18 * 0.9 : 0);
        const z = i === 2 ? -push18 * 2.6 : 0;
        const y = 0;
        const glow = 0.5 + (g.peakNits > GENS[0].peakNits ? bright * 0.45 : 0);
        return (
          <React.Fragment key={g.short}>
            <group position={[x, y, z]} rotation={[0, rotFor(i), 0]}>
              <PhoneModel {...g.model} screenGlow={glow} />
            </group>
            <ContactShadow x={x} z={z} floorY={FLOOR_Y} height={y - h / 2 - FLOOR_Y} width={1.25} />
          </React.Fragment>
        );
      })}
    </DeviceStage>
  );
};
