import React from "react";
import { AbsoluteFill } from "remotion";
import { Background } from "../components/Background";
import { DeviceStage } from "../three/DeviceStage";
import { FloatingDevice } from "../three/Studio";
import { PhoneModel } from "../three/PhoneModel";

/** Front / back / glass variants side by side – for tuning materials. */
export const PhoneShowcase: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <DeviceStage distance={9} cameraHeight={0.4} floorY={-2.6}>
      <FloatingDevice position={[-0.75, 0.9, 0]} rotationY={-0.5}>
        <PhoneModel color="#2B3A55" frameMaterial="titanium" cornerRadius={0.17} camera={{ lenses: 3, layout: "triangle" }} />
      </FloatingDevice>
      <FloatingDevice position={[0.75, 0.9, 0]} rotationY={Math.PI + 0.5} phase={1}>
        <PhoneModel color="#C9C3B8" frameMaterial="aluminum" cornerRadius={0.1} camera={{ lenses: 3, layout: "vertical" }} />
      </FloatingDevice>
      <FloatingDevice position={[0, -1.3, 0.5]} rotationY={Math.PI - 0.35} phase={2} floorY={-2.6}>
        <PhoneModel color="#6E2BFF" frameMaterial="glass" cornerRadius={0.22} camera={{ lenses: 2, layout: "row", bumpPosition: "top-center" }} />
      </FloatingDevice>
    </DeviceStage>
  </AbsoluteFill>
);
