import { Card } from "@/components/ui/card";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { getChampionsByKey, getGameVersion } from "@/lib/ddragon";
import { formatCompact } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { getMasteries } from "../queries";

const text = fr.profile.masteries;

export function MasteriesSkeleton() {
  return <SkeletonCard title={text.title} rows={1} row="h-27" />;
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
        {masteries.map(({ championId, points }) => {
          const champion = champions.get(championId);
          return (
            <li key={championId} className="flex min-w-0 flex-col items-center gap-1.5 rounded-[10px] bg-raised px-2 py-3 text-center">
              <ChampionIcon version={version} championId={champion?.id} size={44} className="size-11 rounded-full" />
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
