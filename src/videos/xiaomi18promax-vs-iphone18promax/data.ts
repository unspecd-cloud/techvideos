/**
 * All on-screen values, derived from data/xiaomi18promax-vs-iphone18promax.json
 * (official sources + values supplied by the channel owner, marked there).
 */
import D from "../../../data/xiaomi18promax-vs-iphone18promax.json";

const xi = D.phones.xiaomi.specs;
const ip = D.phones.iphone.specs;
const xd = xi.dimensions.variants[0]; // Black (the colour shown)
const id = ip.dimensions.variants[0];

export const NAMES = [D.phones.xiaomi.name, D.phones.iphone.name] as const;

export const SPECS = {
  thickness: [xd.thicknessMm, id.thicknessMm],
  weight: [xd.weightG, id.weightG],
  size: [`${xi.display.sizeIn}-inch`, `${ip.display.sizeIn}-inch`],
  resolution: [xi.display.resolution.replace(" x ", " × "), ip.display.resolution.replace(" x ", " × ")],
  refresh: ["120 Hz", "120 Hz"],
  nits: [xi.display.peakBrightnessNits, ip.display.peakBrightnessNits],
  nitsLabel: ["HDR peak", "Outdoor peak"],
  rear: { size: `${xi.rearDisplay.sizeIn}-inch rear display`, detail: `${xi.rearDisplay.resolution.replace(" x ", " × ")}, ${xi.rearDisplay.peakBrightnessNits.toLocaleString("en-US")} nits` },
  chip: [xi.chip.name, ip.chip.name],
  ram: ["12 or 16 GB RAM", `${ip.memory.ramGB} GB RAM`],
  mainCam: [`${xi.rearCameras.main.mp} MP main`, `${ip.rearCameras.main.mp} MP main`],
  zoom: ["17–75 mm", "13–200 mm"],
  zoomLabel: ["Optical range", "Optical-quality range"],
  mah: [xi.battery.capacityMah, ip.battery.capacityMah as number],
  wired: ["100 W wired", "60 W adapter"],
  wireless: [
    `${xi.charging.wirelessW} W wireless · ${xi.charging.fullChargeMinutesWireless} min`,
    `${ip.charging.wirelessW} W wireless · ${ip.charging.fullChargeMinutesWireless} min`,
  ],
  full: [`Full in ${xi.charging.fullChargeMinutesWired} min`, `Full in ${ip.charging.fullChargeMinutesWired} min`],
  only: ["IR blaster", "Camera Control"],
  who: ["For faster charging and rear display", "For zoom range and satellite features"],
} as const;

const eur = (v: number) => `€${v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const usd = (v: number) => `$${v.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const gb = (s: string) => s.replace("GB", " GB").replace("TB", " TB");

export const PRICES = {
  xiaomi: D.pricing.xiaomi.map((r) => ({ storage: gb(r.storage), price: eur(r.eur as number) })),
  iphone: D.pricing.iphone.map((r) => ({ storage: gb(r.storage), price: `${usd(r.usd)} / ${eur(r.eur)}` })),
  xiaomiNote: "Not sold in the US",
  label: "Current prices, Dec 2026",
};
