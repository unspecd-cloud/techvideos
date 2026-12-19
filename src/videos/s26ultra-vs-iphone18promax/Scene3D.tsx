import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame } from "remotion";
import { PhoneModel, UNITS_PER_MM as MM } from "../../three/PhoneModel";
import { ContactShadow, ProductStudio } from "../../three/Studio";
import { progress } from "../../lib/motion";
import { VIDEO } from "../../theme";
import { b, durationInFrames } from "./timeline";
import { iphone18ProMax, s26Ultra } from "./phones";
import { phoneColors } from "./colors";
import { cableAt, drawScreen, screenLevel } from "./screens";
import { screenSize } from "../../three/BlueprintPhone";
import { averageColor, useScreenImage, useScreenSurface } from "../../three/screen";
import { ScreenSpill } from "../../three/ScreenSpill";
import { staticFile } from "remotion";

type V = number[];
type Key = [frame: number, value: V];

/**
 * Choreography is written in millimetres (the phones' own unit) and converted
 * to world units with UNITS_PER_MM when applied.
 */

/** Eased interpolation through vector keyframes (each segment eased). */
const track = (f: number, keys: Key[]): V => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0] = keys[i];
    const [f1, v1] = keys[i + 1];
    if (f <= f1) {
      const t = progress(f, f0, f1 - f0);
      return v0.map((x, j) => x + (v1[j] - x) * t);
    }
  }
  return keys[keys.length - 1][1];
};

const PI = Math.PI;
const SX = 47; // phone x offset in the wide two-column shot (matches the 2D grid columns)

// Camera: [px, py, pz, tx, ty, tz]
const WIDE: V = [0, 30, 1000, 0, -60, 0];
const HOOK_A: V = [-46, 92, 610, -2, 34, 0];
const HOOK_B: V = [22, 76, 520, 0, 30, 0];

// Phones: [sx, sy, sz, sRy, ix, iy, iz, iRy]
const P_HOOK: V = [-37, 0, 0, PI + 0.6, 37, 0, 0, PI - 0.6];

const hook = b("hook");
const loopStart = b("loop").start;

/** Camera keyframes over the whole video. */
const cameraKeys: Key[] = [
  [-b("loop").dur, HOOK_A],
  [s(1.5), HOOK_B],
  [hook.end, WIDE],
  // Design: thickness pushes in, frame goes close to the edges.
  [b("design.thickness").start, WIDE],
  [b("design.thickness").start + 40, [0, 20, 640, 0, -25, 0]],
  [b("design.weight").start, [0, 20, 640, 0, -25, 0]],
  [b("design.weight").start + 40, WIDE],
  [b("design.frame").start, WIDE],
  [b("design.frame").start + 44, [0, 120, 420, 0, 30, 0]],
  [b("display.size").start, [0, 120, 420, 0, 30, 0]],
  [b("display.size").start + 44, WIDE],
  // Performance: slow push-in.
  [b("perf.chip").start, WIDE],
  [b("perf.ram").end, [0, 26, 840, 0, -52, 0]],
  // Camera: close on both camera systems, then closer, then a slow slide.
  [b("camera.main").start + 44, [-15, 30, 640, -15, 0, 0]],
  [b("camera.zoom").start, [-15, 30, 640, -15, 0, 0]],
  [b("camera.zoom").start + 50, [-15, 38, 570, -15, 12, 0]],
  [b("camera.key").start, [-15, 38, 570, -15, 12, 0]],
  [b("camera.key").end, [-12, 34, 600, -14, 8, 0]],
  [b("battery.playback").start + 44, WIDE],
  [b("outro").start, WIDE],
  [loopStart, HOOK_A],
];

/** Phone keyframes. Rotations accumulate; S and iPhone always mirror each other. */
const phoneKeys: Key[] = [
  [-b("loop").dur, P_HOOK],
  [s(1.5), P_HOOK],
  [hook.end, [-SX, 0, 0, PI + 0.12, SX, 0, 0, PI - 0.12]],
  // Colors: a slow turn while the finishes change.
  [b("design.colors").end - 40, [-SX, 0, 0, PI - 0.28, SX, 0, 0, PI + 0.28]],
  // Size: turn to the front.
  [b("design.size").start + 60, [-SX, 0, 0, 2 * PI, SX, 0, 0, 0]],
  // Thickness: side profile.
  [b("design.thickness").start - 12, [-SX, 0, 0, 2 * PI, SX, 0, 0, 0]],
  [b("design.thickness").start + 60, [-38, 0, 0, 2.5 * PI, 38, 0, 0, -0.5 * PI]],
  // Weight: back, three-quarter.
  [b("design.weight").start - 8, [-38, 0, 0, 2.5 * PI, 38, 0, 0, -0.5 * PI]],
  [b("design.weight").start + 60, [-SX, 0, 0, 3 * PI + 0.3, SX, 0, 0, -PI - 0.3]],
  // Frame: turn to show the frame edges.
  [b("design.frame").start, [-SX, 0, 0, 3 * PI + 0.3, SX, 0, 0, -PI - 0.3]],
  [b("design.frame").start + 44, [-44, 0, 0, 3 * PI + 0.75, 44, 0, 0, -PI - 0.75]],
  // Display: front.
  [b("display.size").start - 12, [-44, 0, 0, 3 * PI + 0.75, 44, 0, 0, -PI - 0.75]],
  [b("display.size").start + 60, [-SX, 0, 0, 4 * PI, SX, 0, 0, -2 * PI]],
  [b("perf.ram").end - 40, [-SX, 0, 0, 4 * PI, SX, 0, 0, -2 * PI]],
  // Camera: backs, phones closer together.
  [b("camera.main").start + 60, [-41, 0, 0, 5 * PI, 41, 0, 0, -3 * PI]],
  [b("camera.key").end - 36, [-41, 0, 0, 5 * PI, 41, 0, 0, -3 * PI]],
  // Battery: fronts, slight inward angle.
  [b("battery.playback").start + 60, [-SX, 0, 0, 6 * PI - 0.18, SX, 0, 0, -4 * PI + 0.18]],
  // Charging: square to the camera, lifted so the cable has room below.
  [b("battery.charging").start + 40, [-SX, 38, 0, 6 * PI, SX, 38, 0, -4 * PI]],
  [b("battery.charging").end - 16, [-SX, 38, 0, 6 * PI, SX, 38, 0, -4 * PI]],
  // Extras: backs, lifted so the S Pen has room to slide out.
  [b("extras.pen").start + 50, [-SX, 38, 0, 7 * PI, SX, 38, 0, -5 * PI]],
  [b("extras.sim").end - 14, [-SX, 38, 0, 7 * PI, SX, 38, 0, -5 * PI]],
  // Price: phones leave downwards…
  [b("price").start + 46, [-SX, -440, 0, 7 * PI, SX, -440, 0, -5 * PI]],
  // (turned to the front while out of view)
  [b("price").end - 16, [-SX, -440, 0, 8 * PI, SX, -440, 0, -6 * PI]],
  // …and come back up for "who should get which".
  [b("who.samsung").start + 50, [-SX, 0, 0, 8 * PI, SX, 0, 0, -6 * PI]],
  [b("outro").start, [-SX, 0, 0, 8 * PI, SX, 0, 0, -6 * PI]],
  [loopStart, [-37, 0, 0, 9 * PI + 0.6, 37, 0, 0, -7 * PI - 0.6]],
];

function s(seconds: number) {
  return Math.round(seconds * VIDEO.fps);
}

const CameraRig: React.FC<{ v: V }> = ({ v }) => {
  const cam = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  cam.fov = 24;
  cam.near = 5 * MM;
  cam.far = 6000 * MM;
  cam.position.set(v[0] * MM, v[1] * MM, v[2] * MM);
  cam.lookAt(v[3] * MM, v[4] * MM, v[5] * MM);
  cam.updateProjectionMatrix();
  return null;
};

export const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  // The loop pre-roll plays the hook's first moments, so the last frame
  // continues straight into frame 0.
  const f = frame >= loopStart ? frame - durationInFrames : frame;
  const cam = track(f, cameraKeys);
  const p = track(f, phoneKeys);
  const c = phoneColors(frame);

  // Screens: official wallpapers, brightness and charging UI (see screens.ts).
  const sSize = screenSize(s26Ultra);
  const iSize = screenSize(iphone18ProMax);
  const sSurf = useScreenSurface(sSize.width, sSize.height);
  const iSurf = useScreenSurface(iSize.width, iSize.height);
  const sWall = useScreenImage(staticFile("wallpapers/s26-ultra.jpg"));
  const iWall = useScreenImage(staticFile("wallpapers/iphone-18-pro-max.jpg"));
  const sTint = React.useMemo(() => averageColor(sWall), [sWall]);
  const iTint = React.useMemo(() => averageColor(iWall), [iWall]);
  drawScreen(sSurf, sWall, frame, "s");
  drawScreen(iSurf, iWall, frame, "i");
  const sLevel = screenLevel(frame, "s");
  const iLevel = screenLevel(frame, "i");
  const cable = cableAt(frame);

  // S Pen slides out during its beat and back in before the beat ends.
  const pen = b("extras.pen");
  const stylusOut = 62 * (progress(frame, pen.start + 20, 40) - progress(frame, pen.end - 30, 30));

  const sH = s26Ultra.dimensions.height;
  const iH = iphone18ProMax.dimensions.height;
  const floorY = -sH / 2;

  return (
    <ThreeCanvas width={VIDEO.width} height={VIDEO.height} gl={{ antialias: true }}>
      <CameraRig v={cam} />
      <ProductStudio />
      <PhoneModel
        blueprint={s26Ultra}
        color={c.s.body}
        frameColor={c.s.frame}
        screen={{ texture: sSurf.texture, level: sLevel }}
        cable={cable}
        stylusOut={stylusOut}
        position={[p[0] * MM, p[1] * MM, p[2] * MM]}
        rotation={[0, p[3], 0]}
      />
      <PhoneModel
        blueprint={iphone18ProMax}
        color={c.i.body}
        frameColor={c.i.frame}
        screen={{ texture: iSurf.texture, level: iLevel }}
        cable={cable}
        position={[p[4] * MM, (p[5] + floorY + iH / 2) * MM, p[6] * MM]}
        rotation={[0, p[7], 0]}
      />
      <ScreenSpill x={p[0] * MM} z={p[2] * MM} floorY={floorY * MM} rotationY={p[3]} level={sLevel} liftMm={p[1]} color={sTint} width={150 * MM} depth={110 * MM} />
      <ScreenSpill x={p[4] * MM} z={p[6] * MM} floorY={floorY * MM} rotationY={p[7]} level={iLevel} liftMm={p[5]} color={iTint} width={150 * MM} depth={110 * MM} />
      <ContactShadow x={p[0] * MM} z={p[2] * MM} floorY={floorY * MM} height={Math.abs(p[1]) * MM} width={112 * MM} />
      <ContactShadow x={p[4] * MM} z={p[6] * MM} floorY={floorY * MM} height={Math.abs(p[5]) * MM} width={112 * MM} />
    </ThreeCanvas>
  );
};
