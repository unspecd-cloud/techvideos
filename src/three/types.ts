/**
 * Shared 3D device types.
 *
 * The device family is open-ended: Phone is implemented, Tablet and Laptop are
 * reserved here so they can be added without touching any scene code.
 * See DeviceModel.tsx for the dispatcher.
 */

export type FrameMaterial = "titanium" | "aluminum" | "glass";

/** Lens position inside the camera bump, normalised to -0.5..0.5 of the bump. */
export type LensPosition = readonly [x: number, y: number];

export type CameraLayout = {
  lenses: 2 | 3;
  /**
   * Preset arrangement. Ignored when `positions` is given.
   * - vertical: lenses stacked in a pill
   * - triangle: 3 lenses in a square plate (2 lenses: diagonal)
   * - row: lenses side by side in a horizontal pill
   */
  layout?: "vertical" | "triangle" | "row";
  /** Custom lens positions (overrides `layout`). Length should match `lenses`. */
  positions?: readonly LensPosition[];
  /** Where the bump sits, seen from the back. */
  bumpPosition?: "top-left" | "top-center" | "top-right";
  /** Lens radius in world units. */
  lensRadius?: number;
};

export type PhoneConfig = {
  /** Back panel colour (any CSS colour). */
  color: string;
  /** Uniform scale. 1 = ~2 world units tall. */
  size?: number;
  camera: CameraLayout;
  frameMaterial: FrameMaterial;
  /** Corner radius as a fraction of the body width (0 – 0.5). */
  cornerRadius?: number;
  /** Screen emissive strength. */
  screenGlow?: number;
  /** Two CSS colours for the abstract wallpaper. */
  wallpaper?: readonly [string, string];
  /** Real-world body size in millimetres. Overrides the default proportions; `size` still scales. */
  dimensionsMm?: { height: number; width: number; depth: number };
  /**
   * Back design.
   * - island: camera bump on a full glass back (default)
   * - plateau: full-width camera plateau with a glass panel below (unibody)
   */
  design?: "island" | "plateau";
  /** Frame tint (e.g. titanium finish). Defaults to a tint of `color`. */
  frameColor?: string;
  /** Back surface: glass (default) or anodized aluminum. */
  backFinish?: "glass" | "anodized";
  /** Adds flash + LiDAR inside the camera area (triangle layouts). */
  lidar?: boolean;
  /** Multiplier for the soft screen halo (0 = off). */
  haloGlow?: number;
  /** Front camera cut-out drawn on the screen. */
  frontCamera?: "punch-hole" | "island";
};

/** Reserved – implement in TabletModel.tsx. */
export type TabletConfig = Omit<PhoneConfig, "camera"> & {
  camera: CameraLayout;
  aspect?: number;
};

/** Reserved – implement in LaptopModel.tsx. */
export type LaptopConfig = {
  color: string;
  size?: number;
  frameMaterial: FrameMaterial;
  /** Lid opening angle in radians. */
  lidAngle?: number;
  screenGlow?: number;
};

export type DeviceConfig =
  | ({ kind: "phone" } & PhoneConfig)
  | ({ kind: "tablet" } & TabletConfig)
  | ({ kind: "laptop" } & LaptopConfig);
