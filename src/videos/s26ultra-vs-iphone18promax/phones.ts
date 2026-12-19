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
  cornerRadius: 11.5,
  edgeRadius: 0.9,
  frameMaterial: "aluminum",
  framePolish: 0.6,
  back: "matte-glass",
  bezel: 1.35,
  frontCamera: { style: "punch-hole", diameter: 3.6, y: 7.6 },
  camera: {
    style: "rings",
    island: { x: 7.2, y: 7.6, width: 19.6, height: 53, raise: 0.8 },
    lenses: [
      { x: 17, y: 17.4, diameter: 15.2, kind: "lens", protrusion: 1.25 },
      { x: 17, y: 34.1, diameter: 15.2, kind: "lens", protrusion: 1.25 },
      { x: 17, y: 50.8, diameter: 15.2, kind: "lens", protrusion: 1.25 },
      { x: 35.5, y: 17.4, diameter: 12.4, kind: "lens", protrusion: 1.1 },
      { x: 35.5, y: 30.5, diameter: 5.4, kind: "flash", protrusion: 0.2 },
      { x: 35.5, y: 38, diameter: 4.2, kind: "sensor", protrusion: 0.2 },
    ],
  },
  stylus: { diameter: 5.4, length: 104, xFromLeftFront: 14 },
  finishes: [
    { name: "Cobalt Violet", body: "#33315a", frame: "#4b4874" },
    { name: "Sky Blue", body: "#a9bdd6", frame: "#9fb2c8" },
    { name: "Black", body: "#222326", frame: "#3a3b3f" },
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
  cornerRadius: 15.5,
  edgeRadius: 2.1,
  frameMaterial: "aluminum",
  framePolish: 0.4,
  back: "anodized-aluminum",
  backWindow: { top: 51, inset: 4.2, bottom: 4.2, radius: 11.5 },
  bezel: 1.2,
  frontCamera: { style: "island", width: 20.5, height: 6.2, y: 9.4 },
  camera: {
    style: "plateau",
    plateau: { top: 2.3, height: 44.5, inset: 2.3, raise: 1.5, bottomRadius: 8 },
    lenses: [
      { x: 14.6, y: 13.4, diameter: 16.6, kind: "lens", protrusion: 1.5 },
      { x: 14.6, y: 33.4, diameter: 16.6, kind: "lens", protrusion: 1.5 },
      { x: 31.6, y: 23.4, diameter: 16.6, kind: "lens", protrusion: 1.5 },
      { x: 63.2, y: 14.2, diameter: 6.8, kind: "flash", protrusion: 0.25 },
      { x: 63.2, y: 32.4, diameter: 6.8, kind: "sensor", protrusion: 0.25 },
      { x: 52.5, y: 9.2, diameter: 1.3, kind: "mic" },
    ],
  },
  finishes: [
    { name: "Black", body: "#2a2b2e" },
    { name: "Silver", body: "#d7d8da" },
    { name: "Glacier", body: "#c4d4de" },
    { name: "Burgundy", body: "#5b2230" },
  ],
};

export const finish = (spec: PhoneBlueprint, name: string) => {
  const f = spec.finishes.find((x) => x.name === name);
  if (!f) throw new Error(`Unknown finish ${name}`);
  return { body: f.body, frame: f.frame ?? f.body, name: f.name };
};
