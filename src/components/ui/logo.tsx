import { useId } from "react";
import { cn } from "@/lib/cn";
import { fr } from "@/lib/i18n/fr";

// Below this height the fold shadow turns to mud: the emblem is drawn flat, with a thicker stroke.
/** The shaded middle stretch of the ribbon, drawn over it. */
export const RIBBON_FOLD = { x1: 64, y1: 124, x2: 236, y2: 156 };
const SMALL_HEIGHT = 32;
/** The ribbon of the emblem, in a 300 × 280 box. */
export const RIBBON = "280,22 36,118 264,162 20,258";

type LogoProps = {
  /** Height of the emblem in pixels. */
  height?: number;
  /** Shows "Summoner Finder.gg" next to the emblem; `"sm"` from 640 px only, the emblem alone on a phone. Ignored under 32 px. */
  wordmark?: boolean | "sm";
  className?: string;
};

export function Logo({ height = 40, wordmark = true, className }: LogoProps) {
  const id = useId();
  const small = height < SMALL_HEIGHT;
  const showWordmark = wordmark !== false && !small;
  // Words that are not always shown cannot be the name of the logo: the emblem carries it.
  const named = !showWordmark || wordmark === "sm";
  const width = Math.round((height * 300) / 280);

  const emblem = (
    <svg
      width={width}
      height={height}
      viewBox="0 0 300 280"
      className={cn("shrink-0", !showWordmark && className)}
      {...(named ? { role: "img", "aria-label": fr.app.name } : { "aria-hidden": true })}
    >
      {small ? (
        <polyline points={RIBBON} fill="none" className="stroke-brand" strokeWidth="56" strokeLinejoin="bevel" />
      ) : (
        <>
          <defs>
            <linearGradient id={`${id}-ribbon`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff3b4f" />
              <stop offset="1" style={{ stopColor: "var(--color-brand)" }} />
            </linearGradient>
            <linearGradient id={`${id}-fold`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6e0814" />
              <stop offset="1" stopColor="#b00d22" />
            </linearGradient>
          </defs>
          <polyline
            points={RIBBON}
            fill="none"
            stroke={`url(#${id}-ribbon)`}
            strokeWidth="44"
            strokeLinejoin="bevel"
          />
          <line {...RIBBON_FOLD} stroke={`url(#${id}-fold)`} strokeWidth="44" />
        </>
      )}
    </svg>
  );

  if (!showWordmark) {
    return emblem;
  }

  return (
    <span className={cn("inline-flex items-center", className)} style={{ gap: Math.round(height * 0.25) }}>
      {emblem}
      <span
        aria-hidden={named || undefined}
        className={cn("font-display leading-none font-bold text-ink", wordmark === "sm" && "max-sm:hidden")}
        style={{ fontSize: Math.round(height * 0.4) }}
      >
        Summoner
        <br />
        <span className="text-brand">Finder</span>
        <span className="font-semibold text-ink-secondary">.gg</span>
      </span>
    </span>
  );
}
