import Link from "next/link";
import { fr } from "@/lib/i18n/fr";
import { formatRiotId, profilePath, type RiotId } from "@/lib/riot-id";

/** Last players searched from this browser. Shows nothing before the first search. */
export function RecentSearches({ recent }: { recent: RiotId[] }) {
  if (recent.length === 0) return null;

  return (
    <nav aria-label={fr.search.recent} className="flex flex-wrap items-center justify-center gap-2">
      <span aria-hidden="true" className="text-[13px] text-ink-muted">
        {fr.search.recentPrefix}
      </span>
      {recent.map((riotId) => (
        <Link
          key={formatRiotId(riotId).toLowerCase()}
          href={profilePath(riotId)}
          className="flex h-11 items-center rounded-full border border-white/10 bg-white/6 px-3.5 text-[13px] text-ink hover:bg-white/10 sm:h-9"
        >
          {formatRiotId(riotId)}
        </Link>
      ))}
    </nav>
  );
}
