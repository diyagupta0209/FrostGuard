import type { CropId, Siting, Soil } from "./types";

export type StageInfo = {
  label: string;
  hindi: string;
  /** Canopy temperature at or below which this stage is hurt. */
  criticalC: number;
  /** Maximum share of yield the model will price in for this stage. */
  cap: number;
};

type CropInfo = {
  label: string;
  hindi: string;
  qPerAcre: number;
  priceInr: number;
  stages: Record<string, StageInfo>;
};

/**
 * Critical temperatures are planning defaults for the demo, in the same
 * ballpark as north-Indian winter advisories. They are not a field trial.
 * Potato and tomato sit near 0°C. Wheat that is only tillering can ride
 * through a much colder night than wheat in flower.
 */
export const CROP_INFO: Record<CropId, CropInfo> = {
  potato: {
    label: "Potato",
    hindi: "आलू",
    qPerAcre: 90,
    priceInr: 1000,
    stages: {
      vegetative: { label: "Vegetative", hindi: "वानस्पतिक", criticalC: -0.5, cap: 0.2 },
      flowering: { label: "Flowering", hindi: "फूल", criticalC: 0, cap: 0.55 },
      bulking: { label: "Tuber bulking", hindi: "कंद भराव", criticalC: 0, cap: 0.4 },
    },
  },
  wheat: {
    label: "Wheat",
    hindi: "गेहूँ",
    qPerAcre: 18,
    priceInr: 2400,
    stages: {
      tillering: { label: "Tillering", hindi: "कल्ले", criticalC: -4, cap: 0.12 },
      heading: { label: "Heading", hindi: "बलियाँ", criticalC: 0, cap: 0.45 },
      flowering: { label: "Flowering", hindi: "फूल", criticalC: 0, cap: 0.55 },
    },
  },
  mustard: {
    label: "Mustard",
    hindi: "सरसों",
    qPerAcre: 7,
    priceInr: 5500,
    stages: {
      vegetative: { label: "Vegetative", hindi: "वानस्पतिक", criticalC: -2, cap: 0.2 },
      flowering: { label: "Flowering", hindi: "फूल", criticalC: -0.5, cap: 0.55 },
      pod: { label: "Pod fill", hindi: "फली", criticalC: -1, cap: 0.35 },
    },
  },
  tomato: {
    label: "Tomato",
    hindi: "टमाटर",
    qPerAcre: 100,
    priceInr: 800,
    stages: {
      vegetative: { label: "Vegetative", hindi: "वानस्पतिक", criticalC: 0, cap: 0.35 },
      flowering: { label: "Flowering", hindi: "फूल", criticalC: 0, cap: 0.55 },
      fruiting: { label: "Fruiting", hindi: "फल", criticalC: 0, cap: 0.5 },
    },
  },
};

export const SITING_INFO: Record<
  Siting,
  { label: string; hindi: string; /** Added to air temperature. Pockets run colder. */ deltaC: number }
> = {
  pocket: { label: "frost pocket", hindi: "पाला जेब", deltaC: -1.5 },
  flat: { label: "flat ground", hindi: "समतल", deltaC: 0 },
  ridge: { label: "ridge", hindi: "ऊँची मेड़", deltaC: 0.5 },
};

export const SOIL_INFO: Record<
  Soil,
  { label: string; hindi: string; bufferC: number }
> = {
  dry: { label: "dry soil", hindi: "सूखी मिट्टी", bufferC: 0 },
  irrigated: { label: "irrigation", hindi: "सिंचाई", bufferC: 0.8 },
};

export function stageInfo(crop: CropId, stage: string): StageInfo {
  const found = CROP_INFO[crop].stages[stage];
  if (!found) {
    throw new Error(`Unknown stage ${stage} for ${crop}`);
  }
  return found;
}

export function stageIds(crop: CropId): string[] {
  return Object.keys(CROP_INFO[crop].stages);
}
