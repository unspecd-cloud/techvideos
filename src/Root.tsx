import React from "react";
import { Composition, Still } from "remotion";
import { VIDEO } from "./theme";
import { DEMO_DURATION, Demo, type DemoProps } from "./Demo";
import { PhoneShowcase } from "./scenes/PhoneShowcase";
import { IPHONE_DURATION, IphoneComparison, type IphoneComparisonProps } from "./videos/iphone-16-17-18-pro";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Demo"
      component={Demo}
      durationInFrames={DEMO_DURATION}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ showSafeZones: false } satisfies DemoProps}
    />
    <Composition
      id="iphone-16-17-18-pro"
      component={IphoneComparison}
      durationInFrames={IPHONE_DURATION}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ showSafeZones: false } satisfies IphoneComparisonProps}
    />
    {/* Look-dev still for tweaking the 3D phone */}
    <Still id="PhoneLookDev" component={PhoneShowcase} width={VIDEO.width} height={VIDEO.height} />
  </>
);
