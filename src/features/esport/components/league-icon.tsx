"use client";

import Image from "next/image";
import { useState } from "react";
import { LEAGUE_ICONS } from "../leagues";
import type { LeagueKey } from "../types";

const PIXELS = 20;
const SIZE = "size-5 shrink-0";

/**
 * The emblem of a league, drawn in white whatever its own colors: several are black or navy and
 * would vanish on the dark buttons. "International" groups four events and has a globe instead,
 * white like the others.
 * Decorative: the name of the league is next to it. A logo that does not load leaves the name alone.
 */
export function LeagueIcon({ league }: { league: LeagueKey }) {
  const [failed, setFailed] = useState(false);

  if (league === "international") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`${SIZE} stroke-white`} strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9c-2.6-2.4-3.9-5.4-3.9-9s1.3-6.6 3.9-9Z" />
      </svg>
    );
  }
  if (failed) return null;
  return (
    <Image
      src={LEAGUE_ICONS[league]}
      alt=""
      width={PIXELS}
      height={PIXELS}
      // Like the team logos: Leaguepedia's image host only answers a browser.
      unoptimized
      referrerPolicy="no-referrer"
      className={`${SIZE} object-contain brightness-0 invert`}
      onError={() => setFailed(true)}
    />
  );
}
