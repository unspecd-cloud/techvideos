/**
 * Demo comparison data. The devices are fictional – no real brands, logos or
 * product imagery. Swap this file (or pass props) to produce a new video.
 */
import type { PhoneConfig } from "../three/types";

export type Contender = {
  id: "a" | "b";
  name: string;
  phone: PhoneConfig;
};

export type Round = {
  category: string;
  unit: string;
  a: number;
  b: number;
  decimals?: number;
  /** For specs like weight or price. */
  lowerIsBetter?: boolean;
};

export const CONTENDERS: [Contender, Contender] = [
  {
    id: "a",
    name: "NOVA X1",
    phone: {
      color: "#2B3A55",
      frameMaterial: "titanium",
      cornerRadius: 0.17,
      size: 1,
      camera: { lenses: 3, layout: "triangle", bumpPosition: "top-left" },
    },
  },
  {
    id: "b",
    name: "ORBIT S9",
    phone: {
      color: "#C9C3B8",
      frameMaterial: "aluminum",
      cornerRadius: 0.1,
      size: 1.02,
      camera: { lenses: 3, layout: "vertical", bumpPosition: "top-left" },
    },
  },
];

export const ROUNDS: Round[] = [
  { category: "Peak brightness", unit: "nits", a: 2600, b: 3000 },
  { category: "Battery", unit: "mAh", a: 5000, b: 4700 },
  { category: "Fast charging", unit: "W", a: 45, b: 80 },
  { category: "Geekbench multi", unit: "pts", a: 9120, b: 8640 },
  { category: "Weight · lower wins", unit: "g", a: 199, b: 218, lowerIsBetter: true },
  { category: "Main camera", unit: "MP", a: 50, b: 48 },
];

export const roundWinner = (r: Round): "a" | "b" =>
  (r.lowerIsBetter ? r.a < r.b : r.a > r.b) ? "a" : "b";
