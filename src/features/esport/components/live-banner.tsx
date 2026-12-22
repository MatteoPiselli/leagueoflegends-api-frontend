import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fr } from "@/lib/i18n/fr";
import type { Match } from "../types";
import { TeamBadge } from "./team-badge";

const STREAM_URL = "https://lolesports.com";
// As in a match row, a phone shows the square alone when it holds a logo or a short name.
const NAME = "truncate text-base font-semibold";

/** A match being played, with the score of the series and the way to watch it. */
export function LiveBanner({ match }: { match: Match }) {
  const [first, second] = match.teams;
  return (
    <section aria-label={fr.esport.liveLabel} className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-live-line bg-live-surface px-5 py-4">
      <p className="flex items-center gap-2 text-xs font-bold tracking-[1px] text-brand-text uppercase">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-live" />
        {fr.esport.live(fr.esport.leagues[match.league])}
      </p>
      <p className="flex min-w-0 flex-[1_1_360px] items-center justify-center gap-3 sm:gap-4">
        <strong className={cn(NAME, (first.code || first.image) && "max-sm:sr-only")}>{first.name}</strong>
        <TeamBadge team={first} size="lg" />
        <strong className="shrink-0 font-display text-[26px] font-bold">{fr.esport.score(first.gameWins, second.gameWins)}</strong>
        <TeamBadge team={second} size="lg" />
        <strong className={cn(NAME, (second.code || second.image) && "max-sm:sr-only")}>{second.name}</strong>
      </p>
      {match.bestOf ? <span className="text-[13px] text-ink-secondary">{fr.esport.bestOf(match.bestOf)}</span> : null}
      <a href={STREAM_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses({ className: "max-sm:w-full" })}>
        {fr.esport.watch}
      </a>
    </section>
  );
}
