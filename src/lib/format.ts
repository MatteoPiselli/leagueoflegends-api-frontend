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
