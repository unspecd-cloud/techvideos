import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, staticFile } from "remotion";
import { PhoneModel, UNITS_PER_MM as MM } from "../../three/PhoneModel";
import { ProductStudio } from "../../three/Studio";
import { screenSize } from "../../three/BlueprintPhone";
import { drawCover, useScreenImage, useScreenSurface } from "../../three/screen";
import { iphone18ProMax, s26Ultra, finish } from "./phones";

/**
 * Development still: one phone from the same angles as the reference photos
 * in references/, for side-by-side comparison. Not part of the video.
 */
export type ModelLabProps = {
  phone: "s26" | "iphone";
  view: "back" | "front" | "side" | "closeup" | "pen";
  light: boolean;
};

const Cam: React.FC<{ pos: [number, number, number]; target: [number, number, number]; fov: number }> = ({ pos, target, fov }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.fov = fov;
  cam.near = 5 * MM;
  cam.far = 6000 * MM;
  cam.position.set(pos[0] * MM, pos[1] * MM, pos[2] * MM);
  cam.lookAt(target[0] * MM, target[1] * MM, target[2] * MM);
  cam.updateProjectionMatrix();
  return null;
};

export const ModelLab: React.FC<ModelLabProps> = ({ phone, view, light }) => {
  const spec = phone === "s26" ? s26Ultra : iphone18ProMax;
  const f = phone === "s26" ? finish(s26Ultra, "Black") : finish(iphone18ProMax, "Burgundy");
  const ss = screenSize(spec);
  const surface = useScreenSurface(ss.width, ss.height);
  const img = useScreenImage(staticFile(phone === "s26" ? "wallpapers/s26-ultra.jpg" : "wallpapers/iphone-18-pro-max.jpg"));
  if (img) {
    surface.ctx.fillStyle = "#000";
    surface.ctx.fillRect(0, 0, surface.w, surface.h);
    drawCover(surface, img);
    surface.texture.needsUpdate = true;
  }

  const ry = { back: Math.PI, front: 0, side: Math.PI - 0.5, closeup: Math.PI, pen: Math.PI }[view];
  const cam =
    view === "closeup"
      ? { pos: [0, 31, 480] as [number, number, number], target: [0, 31, 0] as [number, number, number], fov: 14 }
      : { pos: [0, 0, 820] as [number, number, number], target: [0, 0, 0] as [number, number, number], fov: 14 };

  return (
    <AbsoluteFill style={{ background: light ? "#f2f2f4" : "#0a0a0a" }}>
      <ThreeCanvas width={1000} height={1400} gl={{ antialias: true, alpha: true }}>
        <Cam {...cam} />
        <ProductStudio />
        <PhoneModel
          blueprint={spec}
          color={f.body}
          frameColor={f.frame}
          rotation={[0, ry, 0]}
          stylusOut={view === "pen" ? 70 : 0}
          screen={{ texture: surface.texture, level: 1 }}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
