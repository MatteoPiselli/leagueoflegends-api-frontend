import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { WinLoss } from "@/components/ui/win-loss";
import { Winrate } from "@/components/ui/winrate";
import { getGameVersion, profileIconUrl } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";
import type { Queue } from "@/lib/queues";
import { formatRiotId, isRiotId, parseRiotId, profilePath } from "@/lib/riot-id";
import { getInsights } from "../queries";

const text = fr.profile.playedWith;
const ICON = "size-9 shrink-0 rounded-full";
const ROW = "flex min-h-11 items-center gap-3 px-2 py-1";

export function PlayedWithSkeleton() {
  return <SkeletonCard title={text.title} rows={3} row="h-11" />;
}

/** Players met at least twice in the same team over the last matches, each a link to their profile. */
export async function PlayedWithCard({ puuid, userId, queue }: { puuid: string; userId: string; queue: Queue }) {
  const [insights, version] = await Promise.all([getInsights(puuid, queue, userId), getGameVersion()]);
  if (typeof insights === "string") {
    return <ProblemCard title={text.title} problem={insights} />;
  }
  // Across the three queues the teammates are counted on 40 matches, not the 20 of the summary:
  // like Champions, the card then names its scope without a count.
  const scope = queue === "all" ? fr.profile.queues.scopes.all : fr.profile.stats.scope(fr.profile.queues.scopes[queue], insights.summary.games);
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
              {mate.profileIconId === null ? (
                // No known match carries an icon: the initial of the name stands for it.
                <span aria-hidden="true" className={`flex items-center justify-center bg-inset text-xs font-bold text-ink-secondary ${ICON}`}>
                  {[...mate.gameName][0]?.toUpperCase()}
                </span>
              ) : (
                // The icon worn in the teammate's last known match. Decorative: the name is next to it.
                <Image src={profileIconUrl(version, mate.profileIconId)} alt="" width={36} height={36} sizes="36px" className={`bg-inset ${ICON}`} />
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className="truncate font-semibold">
                  {mate.gameName} <span className="font-normal text-ink-muted">#{mate.tagLine}</span>
                </strong>
                <span className="text-xs text-ink-muted">{text.together(mate.games)}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <Winrate value={mate.winrate} className="text-[13px]" />
                <span className="text-xs text-ink-muted">
                  <WinLoss wins={mate.wins} losses={mate.games - mate.wins} />
                </span>
              </span>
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
