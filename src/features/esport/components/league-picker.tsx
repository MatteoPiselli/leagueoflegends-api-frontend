import { PillLink } from "@/components/ui/pill-link";
import { fr } from "@/lib/i18n/fr";
import { leagueHref } from "../leagues";
import { LEAGUE_KEYS, type LeagueKey } from "../types";
import { LeagueIcon } from "./league-icon";

/** The leagues as links: the choice lives in the address. */
export function LeaguePicker({ current }: { current: LeagueKey }) {
  return (
    <nav aria-label={fr.esport.pickerLabel}>
      <ul className="flex flex-wrap gap-1.5">
        {LEAGUE_KEYS.map((league) => (
          <li key={league}>
            <PillLink href={leagueHref(league)} active={league === current} icon={<LeagueIcon league={league} />}>
              {fr.esport.leagues[league]}
            </PillLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
