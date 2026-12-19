import React from "react";
import { AbsoluteFill } from "remotion";
import { Background } from "../../components/Background";
import { KEYNOTE } from "../../theme";
import { Stage } from "./Stage";
import { Overlay } from "./Overlay";
import { SafeZoneGuide } from "../../components/SafeZoneGuide";

export { DURATION_IN_FRAMES as IPHONE_DURATION } from "./timeline";

export type IphoneComparisonProps = { showSafeZones: boolean };

/**
 * iPhone 16 Pro vs 17 Pro vs 18 Pro – what changed.
 * Keynote look: black, white, grey, one accent; one easing curve; one
 * persistent 3D stage; text beats with matching entrances and exits.
 */
export const IphoneComparison: React.FC<IphoneComparisonProps> = ({ showSafeZones }) => (
  <AbsoluteFill>
    <Background color={KEYNOTE.colors.bg} intensity={0} particles={false} vignette={false} />
    <Stage />
    <Overlay />
    {showSafeZones ? <SafeZoneGuide /> : null}
  </AbsoluteFill>
);
