import React from "react";
import { Composition, Still } from "remotion";
import { VIDEO } from "./theme";
import { DEMO_DURATION, Demo, type DemoProps } from "./Demo";
import { PhoneShowcase } from "./scenes/PhoneShowcase";
import { ModelLab, type ModelLabProps } from "./videos/s26ultra-vs-iphone18promax/ModelLab";
import { IPHONE_DURATION, IphoneComparison, type IphoneComparisonProps } from "./videos/iphone-16-17-18-pro";
import {
  S26_VS_IPHONE18_DURATION,
  S26UltraVsIphone18ProMax,
  type S26VsIphone18Props,
} from "./videos/s26ultra-vs-iphone18promax";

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
    <Composition
      id="s26ultra-vs-iphone18promax"
      component={S26UltraVsIphone18ProMax}
      durationInFrames={S26_VS_IPHONE18_DURATION}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ showSafeZones: false } satisfies S26VsIphone18Props}
    />
    {/* Look-dev still for tweaking the 3D phone */}
    <Still id="PhoneLookDev" component={PhoneShowcase} width={VIDEO.width} height={VIDEO.height} />
    <Still
      id="ModelLab"
      component={ModelLab}
      width={1000}
      height={1400}
      defaultProps={{ phone: "s26", view: "back", light: true } satisfies ModelLabProps}
    />
  </>
);
