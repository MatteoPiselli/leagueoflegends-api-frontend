import Image from "next/image";
import type { ReactNode } from "react";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAgo } from "@/lib/dates";
import { getGameVersion, profileIconUrl } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";
import { formatRiotId, type RiotId } from "@/lib/riot-id";
import { getSummoner } from "../queries";
import { RefreshButton } from "./refresh-button";

const ICON = "size-16 shrink-0 rounded-[14px] bg-inset sm:size-22 sm:rounded-2xl";

/** The player's name is the page heading in every state: loading, found or not. */
function Frame({ riotId, icon, meta, action }: { riotId: RiotId; icon?: ReactNode; meta?: ReactNode; action?: ReactNode }) {
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-4">
      <div className="flex min-w-0 flex-[1_1_300px] items-center gap-3.5 sm:gap-5">
        {icon}
        <div className="flex min-w-0 flex-col gap-1 sm:gap-2">
          <h1 className="font-display text-[26px] leading-tight font-bold wrap-anywhere text-ink sm:text-[34px] sm:tracking-[-0.5px]">
            {riotId.gameName} <span className="text-lg font-medium text-ink-muted sm:text-[34px]">#{riotId.tagLine}</span>
          </h1>
          {meta}
        </div>
      </div>
      {action}
    </section>
  );
}

/** Shown while the player is read: the name comes from the address, the rest is on its way. */
export function ProfileHeaderSkeleton({ riotId }: { riotId: RiotId }) {
  return (
    <Frame
      riotId={riotId}
      icon={<Skeleton className={ICON} />}
      meta={
        <div role="status">
          <span className="sr-only">{fr.profile.loading}</span>
          <Skeleton className="h-5 w-40" />
        </div>
      }
    />
  );
}

/** Icon, Riot ID, level, date of the last read from Riot and the button that asks for a new one. */
export async function ProfileHeader({ riotId, userId }: { riotId: RiotId; userId: string }) {
  const [summoner, version] = await Promise.all([getSummoner(riotId.gameName, riotId.tagLine, userId), getGameVersion()]);

  if (typeof summoner === "string") {
    const problem = fr.profile.problems[summoner];
    const title = typeof problem.title === "string" ? problem.title : problem.title(formatRiotId(riotId));
    return (
      <div className="flex flex-col gap-6">
        {/* No icon: an empty square would read as one still loading. */}
        <Frame riotId={riotId} />
        <ErrorState title={title} message={problem.message} />
      </div>
    );
  }

  return (
    <Frame
      riotId={summoner}
      // Decorative: the name is next to it.
      icon={
        <div className="relative shrink-0">
          <Image src={profileIconUrl(version, summoner.profileIconId)} alt="" width={88} height={88} sizes="88px" preload className={ICON} />
          {/* The level sits on the lower edge of the icon, as in the game. */}
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-line-strong bg-canvas px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-ink">
            <span className="sr-only">{fr.profile.level}</span>
            {summoner.summonerLevel}
          </span>
        </div>
      }
      meta={
        <p className="text-[13px] text-ink-muted">{fr.profile.updated(formatAgo(summoner.updatedAt))}</p>
      }
      action={<RefreshButton summoner={summoner} />}
    />
  );
}
