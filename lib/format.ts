export function inr(amount: number, digits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(amount);
}

/** Headline money, rounded to the nearest thousand once the loss is large. */
export function inrAbout(amount: number): string {
  if (amount >= 1000) return inr(Math.round(amount / 1000) * 1000);
  return inr(Math.round(amount));
}

export function pct(fraction: number): string {
  const value = fraction * 100;
  const rounded = Math.round(value * 10) / 10;
  if (Number.isInteger(rounded)) return `${rounded.toFixed(0)}%`;
  return `${rounded.toFixed(1)}%`;
}

export function celsius(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const body = Number.isInteger(rounded)
    ? Math.abs(rounded).toFixed(0)
    : Math.abs(rounded).toFixed(1);
  if (rounded < 0) return `−${body}°C`;
  return `${body}°C`;
}

export function acres(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const body = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
  return `${body} acre${rounded === 1 ? "" : "s"}`;
}
