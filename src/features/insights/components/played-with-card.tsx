import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { Winrate } from "@/components/ui/winrate";
import { fr } from "@/lib/i18n/fr";
import type { Queue } from "@/lib/queues";
import { formatRiotId, isRiotId, parseRiotId, profilePath } from "@/lib/riot-id";
import { getInsights } from "../queries";

const text = fr.profile.playedWith;
const ROW = "flex min-h-11 items-center gap-3 px-2 py-1";

export function PlayedWithSkeleton() {
  return <SkeletonCard title={text.title} rows={3} row="h-11" />;
}

/** Players met at least twice in the same team over the last matches, each a link to their profile. */
export async function PlayedWithCard({ puuid, userId, queue }: { puuid: string; userId: string; queue: Queue }) {
  const insights = await getInsights(puuid, queue, userId);
  if (typeof insights === "string") {
    return <ProblemCard title={text.title} problem={insights} />;
  }
  const scope = fr.profile.stats.scope(fr.profile.queues.scopes[queue], insights.summary.games);
  if (insights.playedWith.length === 0) {
    return (
      <EmptyCard title={text.title} aside={scope}>
        {text.empty}
      </EmptyCard>
    );
  }
  return (
    <Card title={text.title} aside={scope}>
      <ul className="-mx-2 flex flex-col">
        {insights.playedWith.map((mate) => {
          const row = (
            <>
              {/* A match does not carry the icon of a player: their initial stands for it. */}
              <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-inset text-xs font-bold text-ink-secondary">
                {[...mate.gameName][0]?.toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className="truncate font-semibold">
                  {mate.gameName} <span className="font-normal text-ink-muted">#{mate.tagLine}</span>
                </strong>
                <span className="text-xs text-ink-muted">{text.together(mate.games)}</span>
              </span>
              <Winrate value={mate.winrate} className="text-[13px]" />
            </>
          );
          return (
            <li key={mate.puuid}>
              {isRiotId(parseRiotId(formatRiotId(mate))) ? (
                // Nothing is asked of Riot for a teammate before a click.
                <Link href={profilePath(mate)} prefetch={false} className={`${ROW} rounded-lg transition-colors hover:bg-raised`}>
                  {row}
                </Link>
              ) : (
                // A name the search would refuse has no profile address to link to.
                <div className={ROW}>{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
