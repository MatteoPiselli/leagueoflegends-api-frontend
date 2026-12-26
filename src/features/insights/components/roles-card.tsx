import Image from "next/image";
import { Card } from "@/components/ui/card";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { Winrate } from "@/components/ui/winrate";
import { postIconUrl } from "@/lib/cdragon";
import { fr } from "@/lib/i18n/fr";
import type { Queue } from "@/lib/queues";
import { getInsights } from "../queries";
import { ROLES, type RoleStats } from "../types";

const text = fr.profile.roles;
const stats = fr.profile.stats;

export function RolesSkeleton() {
  return <SkeletonCard title={text.title} rows={ROLES.length} row="h-11" />;
}

/** The five posts, the ones the player took first: how often each was played, and how well. */
export async function RolesCard({ puuid, userId, queue }: { puuid: string; userId: string; queue: Queue }) {
  const insights = await getInsights(puuid, queue, userId);
  if (typeof insights === "string") {
    return <ProblemCard title={text.title} problem={insights} />;
  }
  const scope = fr.profile.queues.scopes[queue];
  const played = insights.byRole.filter(({ games }) => games > 0);
  if (played.length === 0) {
    return (
      <EmptyCard title={text.title} aside={scope}>
        {text.empty}
      </EmptyCard>
    );
  }
  // Some modes have no post: the bars share the games that have one.
  const total = played.reduce((sum, { games }) => sum + games, 0);
  const rows: Array<RoleStats | { role: RoleStats["role"]; games: 0; winrate: null }> = [
    ...played,
    ...ROLES.filter((role) => !played.some((row) => row.role === role)).map((role) => ({ role, games: 0 as const, winrate: null })),
  ];
  return (
    <Card title={text.title} aside={scope}>
      <ul className="flex flex-col gap-1">
        {rows.map(({ role, games, winrate }) => (
          <li key={role} className="flex min-h-11 items-center gap-3">
            <strong className="flex w-22 shrink-0 items-center gap-2 font-semibold">
              {/* An SVG of the game, decorative: the name of the post is written next to it. */}
              <Image src={postIconUrl(role)} alt="" width={20} height={20} unoptimized className="size-5" />
              {text.names[role]}
            </strong>
            {/* Decorative: the number of games is written next to it. */}
            <div aria-hidden="true" className="h-2 min-w-0 flex-1 overflow-hidden rounded bg-track">
              <div className="h-full bg-share" style={{ width: `${(games / total) * 100}%` }} />
            </div>
            <span className="w-16 shrink-0 text-right text-xs text-ink-muted">{stats.games(games)}</span>
            <Winrate value={winrate} className="w-11 shrink-0 text-right text-[13px]" />
          </li>
        ))}
      </ul>
    </Card>
  );
}
