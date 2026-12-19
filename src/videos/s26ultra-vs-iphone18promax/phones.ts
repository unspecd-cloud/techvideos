import data from "../../../data/s26ultra-vs-iphone18promax.json";
import type { PhoneBlueprint } from "../../three/types";

const sDim = data.phones.galaxy_s26_ultra.design.dimensions_mm.value;
const iDim = data.phones.iphone_18_pro_max.design.dimensions_mm.value;

/**
 * Galaxy S26 Ultra: official dimensions; flat sides with tight edge radius,
 * rounded-rectangle corners, matte glass back, Armor Aluminum frame,
 * individual lens rings (three on a slim translucent island), S Pen silo.
 * Colors use Samsung's official names; hex values are visual approximations.
 */
export const s26Ultra: PhoneBlueprint = {
  kind: "phone",
  dimensions: { height: sDim.height, width: sDim.width, thickness: sDim.depth },
  // Measured from the reference photos (references/s26-ultra-back-front-side.jpg):
  // tight, almost square corners; three large lenses in a slim pill outline,
  // two small lenses and the flash in a second column.
  cornerRadius: 6.8,
  edgeRadius: 0.75,
  frameMaterial: "aluminum",
  framePolish: 0.45,
  back: "matte-glass",
  bezel: 1.45,
  frontCamera: { style: "punch-hole", diameter: 3.0, y: 6.6 },
  camera: {
    style: "rings",
    ringFinish: "frame",
    island: { x: 4.4, y: 4.3, width: 20.8, height: 57, raise: 0.35 },
    lenses: [
      { x: 14.7, y: 14.5, diameter: 15.6, glass: 12.4, kind: "lens", protrusion: 1.3 },
      { x: 14.7, y: 32.8, diameter: 15.6, glass: 12.4, kind: "lens", protrusion: 1.3 },
      { x: 14.7, y: 51.1, diameter: 15.6, glass: 12.4, kind: "lens", protrusion: 1.3 },
      { x: 32.9, y: 14.5, diameter: 9.2, glass: 7.0, kind: "lens", protrusion: 1.0 },
      { x: 32.9, y: 23.8, diameter: 4.0, kind: "flash", protrusion: 0.1 },
      { x: 32.9, y: 32.9, diameter: 9.2, glass: 7.0, kind: "lens", protrusion: 1.0 },
    ],
  },
  stylus: { diameter: 5.4, length: 104, xFromLeftFront: 13 },
  buttons: [
    { side: "right", fromTop: 40, length: 22 },
    { side: "right", fromTop: 64, length: 12 },
  ],
  finishes: [
    { name: "Cobalt Violet", body: "#33315a", frame: "#4b4874" },
    { name: "Sky Blue", body: "#a9bdd6", frame: "#9fb2c8" },
    { name: "Black", body: "#1b1c1f", frame: "#323337" },
    { name: "White", body: "#e4e4e1", frame: "#c9cacb" },
    { name: "Silver Shadow", body: "#a4a6aa", frame: "#b1b3b7" },
    { name: "Pink Gold", body: "#dfc2b5", frame: "#cfae9f" },
  ],
};

/**
 * iPhone 18 Pro Max: official dimensions; continuous (squircle) corners,
 * softer edge radius, aluminum unibody with full-width camera plateau,
 * three-lens triangle, color-matched glass window on the lower back.
 */
export const iphone18ProMax: PhoneBlueprint = {
  kind: "phone",
  dimensions: { height: iDim.height, width: iDim.width, thickness: iDim.depth },
  // Measured from references/iphone-18-pro-max-*.jpg: continuous corners,
  // aluminum unibody, full-width plateau inset ~4.5 mm, lens triangle
  // (two stacked left, one centre), flash top right, LiDAR bottom right,
  // colour-matched glass window on the lower back.
  cornerRadius: 14.5,
  edgeRadius: 2.0,
  frameMaterial: "aluminum",
  framePolish: 0.35,
  back: "anodized-aluminum",
  backWindow: { top: 47.5, inset: 4.5, bottom: 4.5, radius: 10.5 },
  bezel: 1.15,
  frontCamera: { style: "island", width: 19.5, height: 5.9, y: 8.6 },
  camera: {
    style: "plateau",
    ringFinish: "body",
    plateau: { top: 3.6, height: 39, inset: 4.5, raise: 1.4, bottomRadius: 8.5 },
    lenses: [
      { x: 14.5, y: 14.0, diameter: 16.2, glass: 12.6, kind: "lens", protrusion: 1.6 },
      { x: 14.4, y: 32.6, diameter: 16.2, glass: 12.6, kind: "lens", protrusion: 1.6 },
      { x: 32.6, y: 23.1, diameter: 16.2, glass: 12.6, kind: "lens", protrusion: 1.6 },
      { x: 63.9, y: 13.0, diameter: 6.9, kind: "flash", protrusion: 0.2 },
      { x: 63.8, y: 33.4, diameter: 6.9, kind: "sensor", protrusion: 0.2 },
      { x: 63.7, y: 23.1, diameter: 0.9, kind: "mic" },
    ],
  },
  buttons: [
    { side: "left", fromTop: 27, length: 7 },
    { side: "left", fromTop: 43, length: 11 },
    { side: "left", fromTop: 57, length: 11 },
    { side: "right", fromTop: 50, length: 17 },
    { side: "right", fromTop: 111, length: 13, accent: true },
  ],
  finishes: [
    { name: "Black", body: "#2a2b2e" },
    { name: "Silver", body: "#d7d8da" },
    { name: "Glacier", body: "#c4d4de" },
    { name: "Burgundy", body: "#4c1d28" },
  ],
};

export const finish = (spec: PhoneBlueprint, name: string) => {
  const f = spec.finishes.find((x) => x.name === name);
  if (!f) throw new Error(`Unknown finish ${name}`);
  return { body: f.body, frame: f.frame ?? f.body, name: f.name };
};
