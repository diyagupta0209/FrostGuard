import { fromIst, nightBounds } from "@/lib/time";
import type { HourPoint } from "@/lib/types";

type OpenMeteoHourly = {
  time?: string[];
  temperature_2m?: number[];
  dew_point_2m?: number[];
  wind_speed_10m?: number[];
  cloud_cover?: number[];
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const latRaw = url.searchParams.get("lat");
  const lonRaw = url.searchParams.get("lon");
  const lat = latRaw?.trim() ? Number(latRaw) : NaN;
  const lon = lonRaw?.trim() ? Number(lonRaw) : NaN;
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return Response.json({ error: "Latitude and longitude are out of range." }, { status: 400 });
  }

  const endpoint = new URL("https://api.open-meteo.com/v1/forecast");
  endpoint.searchParams.set("latitude", lat.toFixed(4));
  endpoint.searchParams.set("longitude", lon.toFixed(4));
  endpoint.searchParams.set("hourly", "temperature_2m,dew_point_2m,wind_speed_10m,cloud_cover");
  endpoint.searchParams.set("timezone", "Asia/Kolkata");
  endpoint.searchParams.set("forecast_days", "3");
  endpoint.searchParams.set("wind_speed_unit", "ms");

  try {
    const response = await fetch(endpoint, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "FrostGuard/0.1 (local demo)" },
    });
    if (!response.ok) {
      return Response.json({ error: "Open-Meteo did not return a forecast." }, { status: 502 });
    }
    const payload = (await response.json()) as { hourly?: OpenMeteoHourly };
    const hours = sliceComingNight(payload.hourly);
    if (hours.length !== 15 || hours.some((h, i) => ![h.tempC, h.dewpointC, h.windMs, h.cloudPct].every(Number.isFinite) || h.windMs < 0 || h.cloudPct < 0 || h.cloudPct > 100 || (i > 0 && Date.parse(h.time) - Date.parse(hours[i - 1].time) !== 3600000))) {
      return Response.json({ error: "The forecast for the coming night is incomplete or invalid." }, { status: 502 });
    }
    return Response.json({
      source: "open-meteo",
      timezone: "Asia/Kolkata",
      fetchedAt: new Date().toISOString(),
      hours,
    });
  } catch {
    return Response.json({ error: "The live forecast could not be reached. Use the saved night." }, { status: 502 });
  }
}

function sliceComingNight(hourly: OpenMeteoHourly | undefined): HourPoint[] {
  if (!hourly?.time?.length) return [];
  const { start, end } = nightBounds(new Date());
  const hours: HourPoint[] = [];
  for (let index = 0; index < hourly.time.length; index += 1) {
    const stamp = hourly.time[index];
    const temp = hourly.temperature_2m?.[index];
    const dew = hourly.dew_point_2m?.[index];
    const wind = hourly.wind_speed_10m?.[index];
    const cloud = hourly.cloud_cover?.[index];
    if (!stamp || temp === undefined || dew === undefined || wind === undefined || cloud === undefined) continue;
    const instant = parseIstStamp(stamp);
    if (instant < start || instant > end) continue;
    hours.push({
      time: instant.toISOString(),
      tempC: temp,
      dewpointC: dew,
      windMs: wind,
      cloudPct: cloud,
    });
  }
  return hours;
}

function parseIstStamp(stamp: string): Date {
  const [date, time] = stamp.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return fromIst(year, month, day, hour, minute || 0);
}
