import { Suspense } from "react";
import { ChampionsCard, ChampionsSkeleton } from "@/features/champion-stats/components/champions-card";
import { PlayedWithCard, PlayedWithSkeleton } from "@/features/insights/components/played-with-card";
import { RolesCard, RolesSkeleton } from "@/features/insights/components/roles-card";
import { SummaryCard, SummarySkeleton } from "@/features/insights/components/summary-card";
import { getInsights } from "@/features/insights/queries";
import { MatchList, MatchListSkeleton } from "@/features/matches/components/match-list";
import { MasteriesCard, MasteriesSkeleton } from "@/features/masteries/components/masteries-card";
import { QueuePicker } from "@/features/profile/components/queue-picker";
import { getSummoner } from "@/features/profile/queries";
import { RankedCards, RankedSkeleton } from "@/features/ranked/components/ranked-cards";
import type { Queue } from "@/lib/queues";
import { profilePath, type RiotId } from "@/lib/riot-id";

/**
 * Everything under the header of a profile. Each card reads its own data and has its own loading
 * and error states: a slow or failed one does not hold the others. Nothing is drawn for a player
 * who could not be read: the header already says why.
 */
export async function ProfileSections({ riotId, userId, queue, matches, openMatch }: { riotId: RiotId; userId: string; queue: Queue; matches: number; openMatch: string | null }) {
  // Already asked by the header: one read for the two.
  const summoner = await getSummoner(riotId.gameName, riotId.tagLine, userId);
  if (typeof summoner === "string") return null;
  const { puuid } = summoner;
  const path = profilePath(summoner);
  // The read of the matches of the queue that Riot serves: the others wait for it, then find them in the backend's database.
  const insights = getInsights(puuid, queue, userId);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 lg:max-w-95">
        <Suspense fallback={<RankedSkeleton />}>
          <RankedCards puuid={puuid} userId={userId} />
        </Suspense>
        {/* Keyed by queue: another queue shows the skeletons instead of the previous figures. */}
        <Suspense key={`champions-${queue}`} fallback={<ChampionsSkeleton />}>
          <ChampionsCard puuid={puuid} userId={userId} queue={queue} after={insights} />
        </Suspense>
        <Suspense key={`roles-${queue}`} fallback={<RolesSkeleton />}>
          <RolesCard puuid={puuid} userId={userId} queue={queue} />
        </Suspense>
        <Suspense key={`mates-${queue}`} fallback={<PlayedWithSkeleton />}>
          <PlayedWithCard puuid={puuid} userId={userId} queue={queue} />
        </Suspense>
        <Suspense fallback={<MasteriesSkeleton />}>
          <MasteriesCard puuid={puuid} userId={userId} />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
        <Suspense key={`summary-${queue}`} fallback={<SummarySkeleton />}>
          <SummaryCard puuid={puuid} userId={userId} queue={queue} />
        </Suspense>
        <QueuePicker path={path} current={queue} />
        <Suspense key={`matches-${queue}`} fallback={<MatchListSkeleton />}>
          <MatchList puuid={puuid} userId={userId} queue={queue} count={matches} path={path} open={openMatch} after={insights} />
        </Suspense>
      </div>
    </div>
  );
}
