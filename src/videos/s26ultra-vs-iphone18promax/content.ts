import data from "../../../data/s26ultra-vs-iphone18promax.json";
import type { PriceRow } from "../../components/PriceTable";

/**
 * Everything shown on screen that comes from the research file.
 * Prices are formatted from the JSON so the video can never drift from it.
 */
const S = data.phones.galaxy_s26_ultra;
const I = data.phones.iphone_18_pro_max;

export const names = { s: "S26 Ultra", i: "18 Pro Max" };

const usd = (v: number) =>
  "$" + v.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
const eur = (v: number) =>
  "€" + v.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });

type Opt = { storage: string; ram?: string; prices: { currency: string; regular_price: number }[] };
const cell = (o: Opt | undefined) => {
  if (!o) return null;
  const u = o.prices.find((p) => p.currency === "USD")!;
  const e = o.prices.find((p) => p.currency === "EUR")!;
  return { ram: o.ram ? `${o.ram} RAM` : undefined, usd: usd(u.regular_price), eur: eur(e.regular_price) };
};

const order = ["256 GB", "512 GB", "1 TB", "2 TB"];
const sOpts = S.storage_options as Opt[];
const iOpts = I.storage_options as Opt[];

export const priceRows: PriceRow[] = order
  .filter((st) => sOpts.some((o) => o.storage === st) || iOpts.some((o) => o.storage === st))
  .map((st) => ({
    storage: st,
    cells: [cell(sOpts.find((o) => o.storage === st)), cell(iOpts.find((o) => o.storage === st))],
  }));

export const spec = {
  dims: {
    s: S.design.dimensions_mm.value,
    i: I.design.dimensions_mm.value,
  },
  weight: { s: S.design.weight_g.value, i: I.design.weight_g.value },
  playback: { s: S.battery.video_playback_h.value, i: I.battery.video_playback_h.value },
  checked: data.checked_on,
};
