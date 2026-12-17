export const CROPS = ["potato", "wheat", "mustard", "tomato"] as const;
export type CropId = (typeof CROPS)[number];

export const SITINGS = ["pocket", "flat", "ridge"] as const;
export type Siting = (typeof SITINGS)[number];

export const SOILS = ["dry", "irrigated"] as const;
export type Soil = (typeof SOILS)[number];

export type Field = {
  id: string;
  name: string;
  place: string;
  lat: number;
  lon: number;
  crop: CropId;
  stage: string;
  acres: number;
  siting: Siting;
  soil: Soil;
};

export type HourPoint = {
  /** ISO-8601 instant. */
  time: string;
  tempC: number;
  windMs: number;
  cloudPct: number;
  dewpointC: number;
};

export type ScoredHour = HourPoint & {
  canopyC: number;
  below: boolean;
};

export type Band = "Act" | "Watch" | "Clear";

export type Score = {
  band: Band;
  radiative: boolean;
  criticalC: number;
  stageCap: number;
  sitingDeltaC: number;
  moistureBufferC: number;
  coldest: ScoredHour | null;
  hours: ScoredHour[];
  hoursBelow: number;
  degreeHours: number;
  windowStart: string | null;
  windowEnd: string | null;
  damageFraction: number;
  grossInr: number;
  lossInr: number;
  /** ISO instant by which irrigation still helps. Null unless the band is Act. */
  deadline: string | null;
};

export type Lang = "en" | "hi";

export type SkyMode = "radiative" | "windy" | "live";
