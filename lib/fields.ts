import { CROP_INFO, stageIds } from "./crops";
import { CROPS, SITINGS, SOILS, type CropId, type Field, type Siting, type Soil } from "./types";

export const SEED_FIELDS: Field[] = [
  {
    id: "samrala-potato",
    name: "North bund",
    place: "Samrala, Punjab",
    lat: 30.836,
    lon: 76.193,
    crop: "potato",
    stage: "flowering",
    acres: 2.4,
    siting: "pocket",
    soil: "dry",
  },
  {
    id: "samrala-wheat",
    name: "Ridge plot",
    place: "Samrala, Punjab",
    lat: 30.841,
    lon: 76.188,
    crop: "wheat",
    stage: "tillering",
    acres: 3.1,
    siting: "ridge",
    soil: "dry",
  },
];

export function parseField(input: unknown, id: string): Field | { error: string } {
  if (!input || typeof input !== "object") return { error: "Field details are missing." };
  const body = input as Record<string, unknown>;
  const name = cleanText(body.name, 40);
  const place = cleanText(body.place, 60);
  if (!name) return { error: "Give the field a name." };
  if (!place) return { error: "Name the village or district." };
  if (!isCrop(body.crop)) return { error: "Choose potato, wheat, mustard, or tomato." };
  if (typeof body.stage !== "string" || !stageIds(body.crop).includes(body.stage)) {
    return { error: "Choose a growth stage for that crop." };
  }
  if (!isSiting(body.siting)) return { error: "Choose a frost pocket, flat ground, or a ridge." };
  if (!isSoil(body.soil)) return { error: "Say whether the soil is dry or was irrigated yesterday." };
  const acres = numberIn(body.acres, 0.1, 500);
  const lat = numberIn(body.lat, -90, 90);
  const lon = numberIn(body.lon, -180, 180);
  if (acres === null) return { error: "Acres should be between 0.1 and 500." };
  if (lat === null || lon === null) return { error: "Latitude and longitude are out of range." };
  return {
    id,
    name,
    place,
    lat,
    lon,
    crop: body.crop,
    stage: body.stage,
    acres,
    siting: body.siting,
    soil: body.soil,
  };
}

export function applyPatch(current: Field, input: unknown): Field | { error: string } {
  if (!input || typeof input !== "object") return { error: "Nothing to update." };
  const patch = input as Record<string, unknown>;
  return parseField(
    {
      name: patch.name ?? current.name,
      place: patch.place ?? current.place,
      lat: patch.lat ?? current.lat,
      lon: patch.lon ?? current.lon,
      crop: patch.crop ?? current.crop,
      stage: patch.stage ?? current.stage,
      acres: patch.acres ?? current.acres,
      siting: patch.siting ?? current.siting,
      soil: patch.soil ?? current.soil,
    },
    current.id,
  );
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length < 1 || text.length > max) return null;
  return text;
}

function numberIn(value: unknown, min: number, max: number): number | null {
  const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return Math.round(parsed * 1000) / 1000;
}

function isCrop(value: unknown): value is CropId {
  return typeof value === "string" && (CROPS as readonly string[]).includes(value);
}

function isSiting(value: unknown): value is Siting {
  return typeof value === "string" && (SITINGS as readonly string[]).includes(value);
}

function isSoil(value: unknown): value is Soil {
  return typeof value === "string" && (SOILS as readonly string[]).includes(value);
}

export function cropChoices() {
  return CROPS.map((id) => ({ id, ...CROP_INFO[id] }));
}
