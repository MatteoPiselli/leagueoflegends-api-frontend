import { Suspense } from "react";
import { ChampionsCard, ChampionsSkeleton } from "@/features/champion-stats/components/champions-card";
import { PlayedWithCard, PlayedWithSkeleton } from "@/features/insights/components/played-with-card";
import { RolesCard, RolesSkeleton } from "@/features/insights/components/roles-card";
import { SummaryCard, SummarySkeleton } from "@/features/insights/components/summary-card";
import { getInsights } from "@/features/insights/queries";
import { MatchList, MatchListSkeleton } from "@/features/matches/components/match-list";
import { MasteriesCard, MasteriesSkeleton } from "@/features/masteries/components/masteries-card";
import { ProfileTabs } from "@/features/profile/components/profile-tabs";
import { QueuePicker } from "@/features/profile/components/queue-picker";
import { getSummoner } from "@/features/profile/queries";
import { RankedCards, RankedSkeleton } from "@/features/ranked/components/ranked-cards";
import { cn } from "@/lib/cn";
import type { ProfileTab, Queue } from "@/lib/queues";
import { profilePath, type RiotId } from "@/lib/riot-id";

/**
 * Everything under the header of a profile. Each card reads its own data and has its own loading
 * and error states: a slow or failed one does not hold the others. Nothing is drawn for a player
 * who could not be read: the header already says why.
 *
 * The elements come in the order of a phone: ranking, queues, tabs, then the panels, of which the
 * open one alone shows. From 1024 px they all show, in two columns: the ranking and the aside on
 * the left, the rest on the right with the summary moved above the queues.
 */
export async function ProfileSections({ riotId, userId, queue, tab, matches }: { riotId: RiotId; userId: string; queue: Queue; tab: ProfileTab; matches: number }) {
  // Already asked by the header: one read for the two.
  const summoner = await getSummoner(riotId.gameName, riotId.tagLine, userId);
  if (typeof summoner === "string") return null;
  const { puuid } = summoner;
  const path = profilePath(summoner);
  // The read of the matches of the queue that Riot serves: the others wait for it, then find them in the backend's database.
  const insights = getInsights(puuid, queue, userId);

  // The panels of the other tabs stay in the page, for the wide screen that shows them all.
  const panel = (of: ProfileTab) => (of === tab ? undefined : "max-lg:hidden");

  return (
    // The second row takes what the right column has left: the aside stays right under the ranking.
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-6">
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <Suspense fallback={<RankedSkeleton />}>
          <RankedCards puuid={puuid} userId={userId} />
        </Suspense>
      </div>
      <div className="flex min-w-0 flex-col gap-4 max-lg:contents lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <QueuePicker path={path} current={queue} tab={tab} />
        <ProfileTabs path={path} current={tab} queue={queue} matches={matches} />
        {/* Keyed by queue: another queue shows the skeletons instead of the previous figures. */}
        <div className={cn("lg:order-first", panel("matchs"))}>
          <Suspense key={`summary-${queue}`} fallback={<SummarySkeleton />}>
            <SummaryCard puuid={puuid} userId={userId} queue={queue} />
          </Suspense>
        </div>
        <div className={panel("matchs")}>
          <Suspense key={`matches-${queue}`} fallback={<MatchListSkeleton />}>
            <MatchList puuid={puuid} userId={userId} queue={queue} tab={tab} count={matches} path={path} after={insights} />
          </Suspense>
        </div>
      </div>
      <aside className="flex min-w-0 flex-col gap-4 max-lg:contents lg:col-start-1 lg:row-start-2">
        <div className={cn("flex flex-col gap-4", panel("champions"))}>
          <Suspense key={`champions-${queue}`} fallback={<ChampionsSkeleton />}>
            <ChampionsCard puuid={puuid} userId={userId} queue={queue} after={insights} />
          </Suspense>
          <Suspense key={`roles-${queue}`} fallback={<RolesSkeleton />}>
            <RolesCard puuid={puuid} userId={userId} queue={queue} />
          </Suspense>
          <Suspense key={`mates-${queue}`} fallback={<PlayedWithSkeleton />}>
            <PlayedWithCard puuid={puuid} userId={userId} queue={queue} />
          </Suspense>
        </div>
        <div className={panel("maitrises")}>
          <Suspense fallback={<MasteriesSkeleton />}>
            <MasteriesCard puuid={puuid} userId={userId} />
          </Suspense>
        </div>
      </aside>
    </div>
  );
}
