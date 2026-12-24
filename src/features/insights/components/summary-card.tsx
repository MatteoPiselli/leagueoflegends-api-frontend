import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { WinLoss } from "@/components/ui/win-loss";
import { Winrate } from "@/components/ui/winrate";
import { formatDecimal, kdaInk } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import type { Queue } from "@/lib/queues";
import { getInsights } from "../queries";

const text = fr.profile.summary;
const stats = fr.profile.stats;

export function SummarySkeleton() {
  return <SkeletonCard title={text.title} rows={1} row="h-17" />;
}

/** One figure of the summary: what it is, the figure, and a line that puts it in context. */
function Figure({ label, children, detail }: { label: string; children: ReactNode; detail?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="flex flex-col gap-1">
        <span className="font-display text-[22px] leading-8 font-semibold">{children}</span>
        {detail ? <span className="text-xs text-ink-muted">{detail}</span> : null}
      </dd>
    </div>
  );
}

/** The last matches of a queue in four figures: winrate, KDA, CS per minute and the streak under way. */
export async function SummaryCard({ puuid, userId, queue }: { puuid: string; userId: string; queue: Queue }) {
  const insights = await getInsights(puuid, queue, userId);
  if (typeof insights === "string") {
    return <ProblemCard title={text.title} problem={insights} />;
  }
  const { summary, byRole } = insights;
  const scope = fr.profile.queues.scopes[queue];
  if (summary.games === 0) {
    return (
      <EmptyCard title={text.title} aside={scope}>
        {text.empty}
      </EmptyCard>
    );
  }
  const { streak } = summary;
  const mainRole = byRole[0];
  return (
    <Card title={text.title} aside={scope}>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Figure label={text.winrate} detail={<WinLoss wins={summary.wins} losses={summary.losses} />}>
          <Winrate value={summary.winrate} />
        </Figure>
        <Figure label={text.kda} detail={text.average(formatDecimal(summary.kills), formatDecimal(summary.deaths), formatDecimal(summary.assists))}>
          <span className={kdaInk(summary.kda)}>{summary.kda === null ? text.perfectKda : formatDecimal(summary.kda)}</span>
        </Figure>
        <Figure label={text.cs} detail={mainRole ? text.mainRole(fr.profile.roles.names[mainRole.role]) : undefined}>
          {formatDecimal(summary.csPerMinute)}
        </Figure>
        <Figure label={text.streak}>
          {streak ? (
            <span className={streak.result === "win" ? "text-win" : "text-loss"}>
              <span aria-hidden="true">{text.streakShort[streak.result](streak.count)}</span>
              <span className="sr-only">{text.streakSpoken[streak.result](streak.count)}</span>
            </span>
          ) : (
            <span className="text-ink-muted">{stats.none}</span>
          )}
        </Figure>
      </dl>
    </Card>
  );
}
