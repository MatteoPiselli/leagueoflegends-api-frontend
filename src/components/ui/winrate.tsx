import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";

/**
 * A share of wins, 0 to 100: blue above half, pink below, plain at half. `null` when there is
 * no game to compute it from. The figure says it all; the color only helps the eye.
 */
export function Winrate({ value, className }: { value: number | null; className?: string }) {
  if (value === null) return <span className={cn("text-ink-muted", className)}>{fr.profile.stats.none}</span>;
  const rounded = Math.round(value);
  return <strong className={cn("font-semibold", rounded > 50 ? "text-win" : rounded < 50 ? "text-loss" : "text-ink", className)}>{formatPercent(value)}</strong>;
}
