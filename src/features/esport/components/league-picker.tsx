import Link from "next/link";
import { cn } from "@/lib/cn";
import { fr } from "@/lib/i18n/fr";
import { leagueHref } from "../leagues";
import { LEAGUE_KEYS, type LeagueKey } from "../types";
import { LeagueIcon } from "./league-icon";
import { LeagueLabel } from "./league-label";

/** The leagues as links: the choice lives in the address, so it survives a reload and can be shared. */
export function LeaguePicker({ current }: { current: LeagueKey }) {
  return (
    <nav aria-label={fr.esport.pickerLabel}>
      <ul className="flex flex-wrap gap-1.5">
        {LEAGUE_KEYS.map((league) => {
          const active = league === current;
          return (
            <li key={league}>
              <Link
                href={leagueHref(league)}
                // The page stays where it is, and nothing is asked of the backend before a click.
                scroll={false}
                prefetch={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
                  active ? "border-brand bg-brand-soft text-brand-on-soft" : "border-line-strong bg-surface text-ink-secondary hover:bg-raised hover:text-ink",
                )}
              >
                <LeagueIcon league={league} />
                <LeagueLabel>{fr.esport.leagues[league]}</LeagueLabel>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
