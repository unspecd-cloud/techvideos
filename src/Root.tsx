import React from "react";
import { Composition, Still } from "remotion";
import { VIDEO } from "./theme";
import { DEMO_DURATION, Demo, type DemoProps } from "./Demo";
import { PhoneShowcase } from "./scenes/PhoneShowcase";
import { IPHONE_DURATION, IphoneComparison, type IphoneComparisonProps } from "./videos/iphone-16-17-18-pro";
import { XVI_DURATION, XiaomiVsIphone, type XvIProps } from "./videos/xiaomi18promax-vs-iphone18promax";
import { BATTERY_FRAMES, ChargeScreen, RearCharge, RearClock, RearWallpaper } from "./videos/xiaomi18promax-vs-iphone18promax/screens";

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
      id="xiaomi18promax-vs-iphone18promax"
      component={XiaomiVsIphone}
      durationInFrames={XVI_DURATION}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{ mode: "final", showSafeZones: false } satisfies XvIProps}
    />
    {/* Screen textures for Blender (Xiaomi rear display + charging UI) */}
    <Still id="xvi-rear-clock" component={RearClock} width={976} height={596} />
    <Still id="xvi-rear-wallpaper" component={RearWallpaper} width={976} height={596} />
    <Composition id="xvi-rear-charge" component={RearCharge} durationInFrames={BATTERY_FRAMES} fps={VIDEO.fps} width={976} height={596} />
    <Composition
      id="xvi-charge-xiaomi"
      component={ChargeScreen}
      durationInFrames={BATTERY_FRAMES}
      fps={VIDEO.fps}
      width={604}
      height={1312}
      defaultProps={{ phone: "xiaomi" as const }}
    />
    <Composition
      id="xvi-charge-iphone"
      component={ChargeScreen}
      durationInFrames={BATTERY_FRAMES}
      fps={VIDEO.fps}
      width={660}
      height={1434}
      defaultProps={{ phone: "iphone" as const }}
    />
    {/* Look-dev still for tweaking the 3D phone */}
    <Still id="PhoneLookDev" component={PhoneShowcase} width={VIDEO.width} height={VIDEO.height} />
  </>
);
