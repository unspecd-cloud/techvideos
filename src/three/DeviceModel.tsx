import React from "react";
import { PhoneModel } from "./PhoneModel";
import type { DeviceConfig } from "./types";

/**
 * Single entry point for every device kind, so scenes never care what they
 * are showing. To add a device family:
 *   1. Create TabletModel.tsx / LaptopModel.tsx next to PhoneModel.tsx,
 *      reusing roundedSlabGeometry() and the material presets.
 *   2. Replace the matching case below.
 */
export const DeviceModel: React.FC<{ device: DeviceConfig; highlight?: number }> = ({ device, highlight }) => {
  switch (device.kind) {
    case "phone": {
      const { kind: _kind, ...phone } = device;
      return <PhoneModel {...phone} highlight={highlight} />;
    }
    case "tablet":
    // return <TabletModel {...device} highlight={highlight} />;
    case "laptop":
      // return <LaptopModel {...device} highlight={highlight} />;
      throw new Error(`DeviceModel: "${device.kind}" is not implemented yet`);
  }
};
