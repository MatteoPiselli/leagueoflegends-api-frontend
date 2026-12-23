import Image from "next/image";
import { Card } from "@/components/ui/card";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { masteryCrestUrl } from "@/lib/cdragon";
import { getChampionsByKey, getGameVersion } from "@/lib/ddragon";
import { formatCompact } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { getMasteries } from "../queries";

const text = fr.profile.masteries;
// Square at the top, cut to a point at the bottom.
const BANNER = "rounded-t-[10px] [clip-path:polygon(0_0,100%_0,100%_calc(100%-18px),50%_100%,0_calc(100%-18px))]";

export function MasteriesSkeleton() {
  return <SkeletonCard title={text.title} rows={1} row="h-42" />;
}

/** The 3 champions the player has the most mastery points on. */
export async function MasteriesCard({ puuid, userId }: { puuid: string; userId: string }) {
  const [masteries, version] = await Promise.all([getMasteries(puuid, userId), getGameVersion()]);
  if (typeof masteries === "string") {
    return <ProblemCard title={text.title} problem={masteries} />;
  }
  if (masteries.length === 0) {
    return (
      <EmptyCard title={text.title}>
        {text.empty}
      </EmptyCard>
    );
  }
  // Only read once there is a champion to name.
  const champions = await getChampionsByKey(version);
  return (
    <Card title={text.title}>
      <ul className="grid grid-cols-3 gap-2.5">
        {masteries.map(({ championId, level, points }) => {
          const champion = champions.get(championId);
          return (
            // A banner: a strip of cloth cut to a point, the crest of the mastery level pinned on it.
            <li key={championId} className={`flex min-w-0 flex-col items-center gap-1 bg-raised px-2 pt-3 pb-7 text-center ${BANNER}`}>
              <ChampionIcon version={version} championId={champion?.id} size={44} className="size-11 rounded-full" />
              <Image src={masteryCrestUrl(level)} alt={text.level(level)} width={48} height={48} sizes="48px" className="-mt-3 size-12" />
              {/* Without Data Dragon there is no name to give: the points still say something. */}
              {champion ? <strong className="max-w-full truncate text-[13px] font-semibold">{champion.name}</strong> : null}
              <span className="text-xs text-ink-muted">{text.points(formatCompact(points))}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
