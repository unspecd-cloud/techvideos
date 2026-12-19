import React from "react";
import { AbsoluteFill } from "remotion";
import { SAFE, VIDEO } from "../theme";

/** Debug overlay: TikTok UI zones in red. Toggle via the `showSafeZones` prop in Studio. */
export const SafeZoneGuide: React.FC = () => {
  const red = "rgba(255, 40, 60, 0.28)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: VIDEO.width, height: SAFE.top, background: red }} />
      <div style={{ position: "absolute", left: 0, bottom: 0, width: VIDEO.width, height: SAFE.bottom, background: red }} />
      <div style={{ position: "absolute", right: 0, top: SAFE.top, width: SAFE.right, bottom: SAFE.bottom, background: red }} />
      <div
        style={{
          position: "absolute",
          left: SAFE.left,
          top: SAFE.top,
          right: SAFE.right,
          bottom: SAFE.bottom,
          border: "3px dashed rgba(255,255,255,0.6)",
        }}
      />
    </AbsoluteFill>
  );
};
