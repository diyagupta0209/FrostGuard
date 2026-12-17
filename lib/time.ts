const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export type IstParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

export function istParts(date: Date): IstParts {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/** Build an instant from a wall-clock time in Asia/Kolkata. */
export function fromIst(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute = 0,
): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - IST_OFFSET_MS);
}

/**
 * The night a farmer can still act on: 6 PM through 8 AM IST.
 * Before 8 AM, that window is the night already in progress.
 */
export function nightBounds(now: Date): { start: Date; end: Date } {
  const parts = istParts(now);
  let year = parts.year;
  let month = parts.month;
  let day = parts.day;
  if (parts.hour < 8) {
    const previous = new Date(Date.UTC(year, month - 1, day) - 24 * 60 * 60 * 1000);
    year = previous.getUTCFullYear();
    month = previous.getUTCMonth() + 1;
    day = previous.getUTCDate();
  }
  const start = fromIst(year, month, day, 18, 0);
  const end = new Date(start.getTime() + 14 * 60 * 60 * 1000);
  return { start, end };
}

export function clock(iso: string): string {
  const parts = istParts(new Date(iso));
  const suffix = parts.hour >= 12 ? "PM" : "AM";
  const hour = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  const minute = String(parts.minute).padStart(2, "0");
  return `${hour}:${minute} ${suffix}`;
}

export function clockHi(iso: string): string {
  const parts = istParts(new Date(iso));
  const hour = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  const minute = String(parts.minute).padStart(2, "0");
  const part = parts.hour < 12 ? "सुबह" : parts.hour < 17 ? "दोपहर" : "शाम";
  return `${part} ${hour}:${minute}`;
}

export function windowLabel(startIso: string, endIso: string): string {
  const start = clock(startIso);
  const end = clock(endIso);
  const startSuffix = start.slice(-2);
  const endSuffix = end.slice(-2);
  if (startSuffix === endSuffix) {
    return `${start.slice(0, -3)}–${end}`;
  }
  return `${start}–${end}`;
}

export function windowLabelHi(startIso: string, endIso: string): string {
  return `${clockHi(startIso)} से ${clockHi(endIso)}`;
}
