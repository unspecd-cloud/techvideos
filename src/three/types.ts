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

/* ------------------------------------------------------------------ */
/* Blueprints: millimetre-accurate device descriptions                 */
/* ------------------------------------------------------------------ */
/**
 * A PhoneBlueprint describes a real phone from its official dimensions:
 * outline, edge rounding, every lens / flash / sensor position measured on the
 * back in mm, stylus silo, front camera. PhoneModel renders it when the
 * `blueprint` prop is given (see BlueprintPhone.tsx). All lengths in mm.
 * Tablet and laptop blueprints can follow the same pattern.
 */
export type BlueprintDimensions = {
  height: number;
  width: number;
  /** Body thickness without camera bump. */
  thickness: number;
};

export type BlueprintFinish = {
  /** Official color name, shown on screen. */
  name: string;
  /** Back / body color. */
  body: string;
  /** Frame color (defaults to body). */
  frame?: string;
};

export type BlueprintBase = {
  dimensions: BlueprintDimensions;
  /** Corner radius of the outline seen from the front. */
  cornerRadius: number;
  /** Radius of the edge where frame meets front/back (flat sides = small). */
  edgeRadius: number;
  frameMaterial: "aluminum" | "titanium" | "steel";
  /** Metal sheen of the frame: 0 = satin, 1 = polished. */
  framePolish: number;
};

export type BlueprintLens = {
  /** Position measured on the BACK as you look at it: from the left edge and from the top edge. */
  x: number;
  y: number;
  /** Outer diameter of the ring. */
  diameter: number;
  kind: "lens" | "flash" | "sensor" | "mic";
  /** How far the ring stands proud of the surface it sits on. */
  protrusion?: number;
  /** Diameter of the glass inside the ring (defaults to 78% of the ring). */
  glass?: number;
};

export type BlueprintCamera =
  | {
      /** Full-width raised plateau carrying the lenses (one-piece with the body). */
      style: "plateau";
      plateau: { top: number; height: number; inset: number; raise: number; bottomRadius: number };
      lenses: BlueprintLens[];
      ringFinish?: "frame" | "body";
    }
  | {
      /** Individual rings, optionally some of them grouped on a slim island. */
      style: "rings";
      island?: { x: number; y: number; width: number; height: number; raise: number };
      /** Ring finish: "frame" = frame-colored metal, "body" = body color. */
      ringFinish?: "frame" | "body";
      lenses: BlueprintLens[];
    };

export type PhoneBlueprint = BlueprintBase & {
  kind: "phone";
  back: "matte-glass" | "anodized-aluminum";
  /** Optional glass window on an aluminum back (e.g. for wireless charging). */
  backWindow?: { top: number; inset: number; bottom: number; radius: number };
  camera: BlueprintCamera;
  /** Front: display border and the cutout for the front camera. */
  bezel: number;
  frontCamera: { style: "punch-hole"; diameter: number; y: number } | { style: "island"; width: number; height: number; y: number };
  stylus?: { diameter: number; length: number; xFromLeftFront: number };
  /** Side buttons, measured from the top edge. side: as seen from the front. */
  buttons: { side: "left" | "right"; fromTop: number; length: number; accent?: boolean }[];
  finishes: BlueprintFinish[];
};
