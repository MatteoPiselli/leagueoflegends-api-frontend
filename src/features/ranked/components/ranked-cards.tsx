import { Card } from "@/components/ui/card";
import { ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { formatPercent, winrateOf } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { getRanked } from "../queries";
import { divisionNumber, type RankedEntry, type Tier } from "../types";

const text = fr.profile.ranked;

// Written in full: Tailwind only keeps the classes it can read in the source.
const TIER_STYLE: Record<Tier, string> = {
  IRON: "border-tier-iron text-tier-iron",
  BRONZE: "border-tier-bronze text-tier-bronze",
  SILVER: "border-tier-silver text-tier-silver",
  GOLD: "border-tier-gold text-tier-gold",
  PLATINUM: "border-tier-platinum text-tier-platinum",
  EMERALD: "border-tier-emerald text-tier-emerald",
  DIAMOND: "border-tier-diamond text-tier-diamond",
  MASTER: "border-tier-master text-tier-master",
  GRANDMASTER: "border-tier-grandmaster text-tier-grandmaster",
  CHALLENGER: "border-tier-challenger text-tier-challenger",
};

/** "Diamant II · 64 LP", "Maître · 312 LP". */
function rankLine({ tier, division, lp }: RankedEntry): string {
  return `${text.tiers[tier]}${division ? ` ${division}` : ""} · ${text.lp(lp)}`;
}

function WinLoss({ entry }: { entry: RankedEntry }) {
  return (
    <>
      <span aria-hidden="true">{fr.profile.stats.record(entry.wins, entry.losses)}</span>
      <span className="sr-only">{fr.profile.stats.recordSpoken(entry.wins, entry.losses)}</span>
    </>
  );
}

function Unranked() {
  return <p className="text-ink-muted">{text.unranked}</p>;
}

/** The main queue: badge, rank, record over the season and its share of wins as a bar. */
function SoloCard({ entry }: { entry: RankedEntry | null }) {
  if (!entry) {
    return (
      <Card title={text.solo}>
        <Unranked />
      </Card>
    );
  }
  const winrate = winrateOf(entry.wins, entry.losses);
  return (
    <Card title={text.solo} className="gap-3.5">
      <div className="flex items-center gap-3.5">
        {/* Decorative: the rank is written next to it. */}
        <span aria-hidden="true" className={`flex size-14 shrink-0 items-center justify-center rounded-full border-[3px] font-display font-bold ${TIER_STYLE[entry.tier]}`}>
          {text.badges[entry.tier]}
          {entry.division ? divisionNumber(entry.division) : null}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <strong className="font-display text-xl font-bold">{rankLine(entry)}</strong>
          <span className="text-[13px] text-ink-muted">
            <WinLoss entry={entry} />
            {winrate === null ? null : ` · ${formatPercent(winrate)}`}
          </span>
        </div>
      </div>
      {winrate === null ? null : (
        <div aria-hidden="true" className="h-2 overflow-hidden rounded-sm bg-track">
          <div className="h-full bg-win" style={{ width: `${winrate}%` }} />
        </div>
      )}
    </Card>
  );
}

/** The second queue, on one line. */
function FlexCard({ entry }: { entry: RankedEntry | null }) {
  return (
    <Card title={text.flex} className="gap-1">
      {entry ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <strong className="text-[15px] font-semibold">{rankLine(entry)}</strong>
          <span className="text-[13px] text-ink-muted">
            <WinLoss entry={entry} />
          </span>
        </div>
      ) : (
        <Unranked />
      )}
    </Card>
  );
}

export function RankedSkeleton() {
  return <SkeletonCard title={text.solo} rows={1} row="h-14" loading={text.title} />;
}

/** The two ranked queues of the player, a card each. */
export async function RankedCards({ puuid, userId }: { puuid: string; userId: string }) {
  const ranked = await getRanked(puuid, userId);
  if (typeof ranked === "string") {
    return <ProblemCard title={text.title} problem={ranked} />;
  }
  return (
    <>
      <SoloCard entry={ranked.solo} />
      <FlexCard entry={ranked.flex} />
    </>
  );
}
