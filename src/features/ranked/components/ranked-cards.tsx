import Image from "next/image";
import { Card } from "@/components/ui/card";
import { ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { rankEmblemUrl } from "@/lib/cdragon";
import { formatPercent, winrateOf } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { getRanked } from "../queries";
import type { RankedEntry, Tier } from "../types";

const text = fr.profile.ranked;

/** The emblem of a tier, or the one of a player without a rank. Decorative: the rank is written next to it. */
function Emblem({ tier, className }: { tier: Tier | null; className: string }) {
  const emblem = tier ? (tier.toLowerCase() as Lowercase<Tier>) : "unranked";
  return (
    <span aria-hidden="true" className={`block shrink-0 overflow-hidden ${className}`}>
      {/* The file has wide empty margins: enlarged so that the emblem fills its box. */}
      <Image src={rankEmblemUrl(emblem)} alt="" width={104} height={104} sizes="104px" className="size-full scale-[1.45] object-contain" />
    </span>
  );
}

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

/** The main queue: emblem, rank, record over the season and its share of wins as a bar. */
function SoloCard({ entry }: { entry: RankedEntry | null }) {
  if (!entry) {
    return (
      <Card title={text.solo} className="gap-3.5">
        <div className="flex items-center gap-3.5">
          <Emblem tier={null} className="size-18" />
          <p className="text-ink-muted">{text.unranked}</p>
        </div>
      </Card>
    );
  }
  const winrate = winrateOf(entry.wins, entry.losses);
  return (
    <Card title={text.solo} className="gap-3.5">
      <div className="flex items-center gap-3.5">
        <Emblem tier={entry.tier} className="size-18" />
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
    <Card title={text.flex} className="gap-2">
      <div className="flex items-center gap-3">
        <Emblem tier={entry?.tier ?? null} className="size-11" />
        {entry ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <strong className="text-[15px] font-semibold">{rankLine(entry)}</strong>
            <span className="text-[13px] text-ink-muted">
              <WinLoss entry={entry} />
            </span>
          </div>
        ) : (
          <p className="text-ink-muted">{text.unranked}</p>
        )}
      </div>
    </Card>
  );
}

export function RankedSkeleton() {
  return <SkeletonCard title={text.solo} rows={1} row="h-18" loading={text.title} />;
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
