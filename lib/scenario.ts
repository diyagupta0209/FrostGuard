import { fromIst } from "./time";
import type { HourPoint } from "./types";

/** Air temperature from 6 PM on 8 Jan through 8 AM on 9 Jan, IST. */
const TEMPS_C = [8, 6.5, 5.2, 4, 3.2, 2.6, 2, 1.6, 1.4, 1.1, 1.2, 1.45, 2.8, 4.5, 6];

/**
 * A clear, calm night cold enough for a frost pocket to cross 0°C,
 * while a ridge stays well above wheat's tillering limit.
 * The windy twin keeps the same air temperature so advice can change
 * without a new forecast.
 */
export function scenarioHours(kind: "radiative" | "windy"): HourPoint[] {
  return TEMPS_C.map((tempC, index) => {
    const day = index < 6 ? 8 : 9;
    const hour = (18 + index) % 24;
    const radiative = kind === "radiative";
    return {
      time: fromIst(2026, 1, day, hour).toISOString(),
      tempC,
      windMs: radiative ? 0.8 : 5.5,
      cloudPct: radiative ? 12 : 75,
      dewpointC: tempC - (radiative ? 1.2 : 4),
    };
  });
}
