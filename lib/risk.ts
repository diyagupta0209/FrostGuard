import { CROP_INFO, SITING_INFO, SOIL_INFO, stageInfo } from "./crops";
import { fromIst, istParts } from "./time";
import type { Field, HourPoint, Score, ScoredHour } from "./types";

/**
 * Canopy = air + siting + irrigation buffer.
 * A frost pocket is 1.5°C colder than the station. A ridge is 0.5°C warmer.
 * Soil irrigated in the last day holds about 0.8°C.
 *
 * Act when the canopy sits at or below the crop's critical temperature
 * for two hours or more. Damage grows with those hours and with how far
 * below critical they are, then a calm clear night adds 20%. Flowering
 * is capped higher than vegetative growth.
 *
 * The weights are demo calibrations so the saved Samrala night prices a
 * flowering potato in a dry pocket near 22% of yield. They are not a
 * published loss curve.
 */
const PER_HOUR = 0.035;
const PER_DEGREE_HOUR = 0.051;
const RADIATIVE_BUMP = 1.2;

export function scoreField(field: Field, hours: HourPoint[]): Score {
  if (!Array.isArray(hours) || hours.length === 0) {
    throw new Error("Weather forecast is unavailable.");
  }
  for (let i = 0; i < hours.length; i++) {
    const h = hours[i];
    const time = Date.parse(h.time);
    if (!Number.isFinite(time) ||
        ![h.tempC, h.windMs, h.cloudPct, h.dewpointC].every(Number.isFinite) ||
        h.windMs < 0 || h.cloudPct < 0 || h.cloudPct > 100) {
      throw new Error("Weather forecast contains invalid readings.");
    }
    if (i > 0 && time - Date.parse(hours[i - 1].time) !== 3600000) {
      throw new Error("Weather forecast must contain consecutive hourly readings.");
    }
  }
  const stage = stageInfo(field.crop, field.stage);
  const sitingDeltaC = SITING_INFO[field.siting].deltaC;
  const moistureBufferC = SOIL_INFO[field.soil].bufferC;
  const crop = CROP_INFO[field.crop];

  const scored: ScoredHour[] = hours.map((hour) => {
    const canopyC = hour.tempC + sitingDeltaC + moistureBufferC;
    return {
      ...hour,
      canopyC,
      below: canopyC <= stage.criticalC,
    };
  });

  const below = scored.filter((hour) => hour.below);
  const hoursBelow = below.length;
  const degreeHours = below.reduce(
    (sum, hour) => sum + Math.max(0, stage.criticalC - hour.canopyC),
    0,
  );
  const coldest = scored.reduce<ScoredHour | null>((best, hour) => {
    if (!best || hour.canopyC < best.canopyC) return hour;
    return best;
  }, null);

  const radiative = isRadiative(scored);
  let damageFraction = 0;
  if (hoursBelow > 0) {
    const raw = hoursBelow * PER_HOUR + degreeHours * PER_DEGREE_HOUR;
    damageFraction = Math.min(stage.cap, raw * (radiative ? RADIATIVE_BUMP : 1));
  }

  const grossInr = field.acres * crop.qPerAcre * crop.priceInr;
  const windowStart = below[0]?.time ?? null;
  const windowEnd = below[below.length - 1]?.time ?? null;

  let band: Score["band"] = "Clear";
  if (hoursBelow >= 2) {
    band = "Act";
  } else if (hoursBelow === 1) {
    band = "Watch";
  } else if (coldest && coldest.canopyC - stage.criticalC <= 1.5) {
    band = "Watch";
  } else if (radiative && coldest && coldest.tempC <= 3) {
    band = "Watch";
  }

  return {
    band,
    radiative,
    criticalC: stage.criticalC,
    stageCap: stage.cap,
    sitingDeltaC,
    moistureBufferC,
    coldest,
    hours: scored,
    hoursBelow,
    degreeHours,
    windowStart,
    windowEnd,
    damageFraction,
    grossInr,
    lossInr: grossInr * damageFraction,
    deadline: band === "Act" ? deadlineFor(windowStart) : null,
  };
}

/** Calm wind and a clear sky over the coldest part of the night. */
function isRadiative(hours: ScoredHour[]): boolean {
  const night = hours.filter((hour) => {
    const hourOfDay = istParts(new Date(hour.time)).hour;
    return hourOfDay <= 6;
  });
  const sample = night.length > 0 ? night : hours;
  if (sample.length === 0) return false;
  const wind = average(sample.map((hour) => hour.windMs));
  const cloud = average(sample.map((hour) => hour.cloudPct));
  return wind < 2 && cloud < 30;
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Morning frost: the useful warning is 7:30 PM the evening before.
 * A frost that starts in the evening: four hours before it starts.
 */
export function deadlineFor(windowStart: string | null): string | null {
  if (!windowStart) return null;
  const start = new Date(windowStart);
  const parts = istParts(start);
  if (parts.hour < 12) {
    const previous = new Date(Date.UTC(parts.year, parts.month - 1, parts.day) - 24 * 60 * 60 * 1000);
    return fromIst(
      previous.getUTCFullYear(),
      previous.getUTCMonth() + 1,
      previous.getUTCDate(),
      19,
      30,
    ).toISOString();
  }
  return new Date(start.getTime() - 4 * 60 * 60 * 1000).toISOString();
}
