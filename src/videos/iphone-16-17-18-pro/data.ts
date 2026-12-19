/**
 * Typed view of data/iphone-16-17-18-pro.json (researched specs + prices).
 * Every on-screen number in this video comes from that file.
 */
import raw from "../../../data/iphone-16-17-18-pro.json";
import type { PhoneConfig } from "../../three/types";

type Phone = (typeof raw.phones)[number];
const byId = (id: string): Phone => {
  const p = raw.phones.find((x) => x.id === id);
  if (!p) throw new Error(`Missing ${id} in data JSON`);
  return p;
};

const p16 = byId("iphone-16-pro");
const p17 = byId("iphone-17-pro");
const p18 = byId("iphone-18-pro");
export const PHONES_RAW = [p16, p17, p18] as const;

const num = (v: unknown): number => {
  if (typeof v !== "number") throw new Error(`Expected number, got ${JSON.stringify(v)}`);
  return v;
};
const price = (p: Phone, cur: "USD" | "EUR"): number => num((p.prices[cur] as { price?: number }).price);

export type Gen = {
  short: string; // "16 Pro"
  /** Visual model. Colours sampled from Apple product images (approximate). */
  model: PhoneConfig;
  weight: number;
  depth: number;
  frame: string;
  chip: string;
  gpuCores: number;
  videoHours: number;
  displayIn: number;
  peakNits: number;
  refreshHz: number;
  usd: number;
  eur: number;
  refurb: boolean;
};

const mm = (p: Phone) => ({
  height: num(p.specs.height_mm.value),
  width: num(p.specs.width_mm.value),
  depth: num(p.specs.depth_mm.value),
});

const gpu = (p: Phone) => Number(/(\d+)\s*[‑-]core GPU/.exec(String(p.specs.gpu.value))?.[1] ?? NaN);
const isRefurb = (p: Phone) =>
  [p.prices.USD, p.prices.EUR].some((x) => (x as { condition?: string }).condition === "refurbished");

export const GENS: [Gen, Gen, Gen] = [
  {
    short: "16 Pro",
    model: {
      // Desert Titanium
      color: "#B69C84",
      frameColor: "#A0866F",
      frameMaterial: "titanium",
      design: "island",
      backFinish: "glass",
      lidar: true,
      dimensionsMm: mm(p16),
      cornerRadius: 0.19,
      camera: { lenses: 3, layout: "triangle", bumpPosition: "top-left" },
      wallpaper: ["#3b2f27", "#9a8270"],
      frontCamera: "island",
      haloGlow: 0,
    },
    weight: num(p16.specs.weight_g.value),
    depth: num(p16.specs.depth_mm.value),
    frame: "Titanium",
    chip: String(p16.specs.chip.value).replace(/ chip$/, ""),
    gpuCores: gpu(p16),
    videoHours: num(p16.specs.video_playback_h.value),
    displayIn: num(p16.specs.display_size_in.value),
    peakNits: num(p16.specs.peak_outdoor_nits.value),
    refreshHz: num(p16.specs.refresh_rate_hz.value),
    usd: price(p16, "USD"),
    eur: price(p16, "EUR"),
    refurb: isRefurb(p16),
  },
  {
    short: "17 Pro",
    model: {
      // Cosmic Orange
      color: "#C2561C",
      frameMaterial: "aluminum",
      design: "plateau",
      backFinish: "anodized",
      dimensionsMm: mm(p17),
      cornerRadius: 0.19,
      camera: { lenses: 3, layout: "triangle" },
      wallpaper: ["#3a1a0a", "#b8561f"],
      frontCamera: "island",
      haloGlow: 0,
    },
    weight: num(p17.specs.weight_g.value),
    depth: num(p17.specs.depth_mm.value),
    frame: "Aluminum",
    chip: String(p17.specs.chip.value).replace(/ chip$/, ""),
    gpuCores: gpu(p17),
    videoHours: num(p17.specs.video_playback_h.value),
    displayIn: num(p17.specs.display_size_in.value),
    peakNits: num(p17.specs.peak_outdoor_nits.value),
    refreshHz: num(p17.specs.refresh_rate_hz.value),
    usd: price(p17, "USD"),
    eur: price(p17, "EUR"),
    refurb: isRefurb(p17),
  },
  {
    short: "18 Pro",
    model: {
      // Burgundy
      color: "#4E1C25",
      frameMaterial: "aluminum",
      design: "plateau",
      backFinish: "anodized",
      dimensionsMm: mm(p18),
      cornerRadius: 0.19,
      camera: { lenses: 3, layout: "triangle" },
      wallpaper: ["#22090d", "#6a2a36"],
      frontCamera: "island",
      haloGlow: 0,
    },
    weight: num(p18.specs.weight_g.value),
    depth: num(p18.specs.depth_mm.value),
    frame: "Aluminum",
    chip: String(p18.specs.chip.value).replace(/ chip$/, ""),
    gpuCores: gpu(p18),
    videoHours: num(p18.specs.video_playback_h.value),
    displayIn: num(p18.specs.display_size_in.value),
    peakNits: num(p18.specs.peak_outdoor_nits.value),
    refreshHz: num(p18.specs.refresh_rate_hz.value),
    usd: price(p18, "USD"),
    eur: price(p18, "EUR"),
    refurb: isRefurb(p18),
  },
];

/** "same" = identical to the previous generation (drawn grey). */
export const sameAsPrev = <K extends keyof Gen>(key: K, i: number): boolean => i > 0 && GENS[i][key] === GENS[i - 1][key];
