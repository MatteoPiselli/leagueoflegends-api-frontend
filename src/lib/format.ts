// Numbers as the interface writes them: French decimal comma, a space before the unit.

const NBSP = "\u00a0";
const ONE_DECIMAL = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const WHOLE = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** `3.84` → "3,8". */
export function formatDecimal(value: number): string {
  return ONE_DECIMAL.format(value);
}

/** `54.4` → "54 %", `0`–`100` expected. */
export function formatPercent(value: number): string {
  return `${Math.round(value)}${NBSP}%`;
}

/** Share of wins, 0 to 100, or `null` without a game. */
export function winrateOf(wins: number, losses: number): number | null {
  const games = wins + losses;
  return games > 0 ? (wins / games) * 100 : null;
}

/** `412345` → "412 k", `1250000` → "1,3 M", `950` → "950". */
export function formatCompact(value: number): string {
  if (value >= 999_500) return `${ONE_DECIMAL.format(value / 1_000_000)}${NBSP}M`;
  if (value >= 1_000) return `${WHOLE.format(Math.round(value / 1_000))}${NBSP}k`;
  return WHOLE.format(value);
}

/** `29412` → "29,4 k", `950` → "950": the thousands of a match, where one decimal still tells players apart. */
export function formatKilo(value: number): string {
  return value >= 1_000 ? `${ONE_DECIMAL.format(value / 1_000)}${NBSP}k` : WHOLE.format(value);
}

/** `1694` seconds → "28:14"; past the hour, "1:02:07". */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const two = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  return hours > 0 ? `${hours}:${two(minutes)}:${two(whole % 60)}` : `${minutes}:${two(whole % 60)}`;
}

/** `22` → "+22", `-18` → "−18" with a true minus sign, `0` → "0". */
export function formatSigned(value: number): string {
  if (value === 0) return "0";
  return `${value > 0 ? "+" : "\u2212"}${WHOLE.format(Math.abs(value))}`;
}

/** The colour of a KDA: grey under 1, white up to 3, blue up to 5, gold from 5 and for a game without a death (`null`). */
export function kdaInk(kda: number | null): string {
  if (kda === null) return "text-gold";
  // The colour follows the figure as it is written, to one decimal: "5,0" is never blue.
  const shown = Math.round(kda * 10) / 10;
  if (shown >= 5) return "text-gold";
  if (shown >= 3) return "text-win";
  return shown >= 1 ? "text-ink" : "text-ink-muted";
}

/** `3000` → "3 000". */
export function formatWhole(value: number): string {
  return WHOLE.format(value);
}
