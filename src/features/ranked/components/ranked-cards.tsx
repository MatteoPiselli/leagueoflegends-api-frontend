import Image from "next/image";
import { Card } from "@/components/ui/card";
import { ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { WinLoss } from "@/components/ui/win-loss";
import { emblemOf, rankEmblemUrl } from "@/lib/cdragon";
import { formatPercent, winrateOf } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { rankName } from "@/lib/rank";
import { getRanked } from "../queries";
import type { RankedEntry, Tier } from "../types";

const text = fr.profile.ranked;

/** The emblem of a tier, or the one of a player without a rank. Decorative: the rank is written next to it. */
function Emblem({ tier, className }: { tier: Tier | null; className: string }) {
  return (
    <span aria-hidden="true" className={`block shrink-0 overflow-hidden ${className}`}>
      {/* The file has wide empty margins: enlarged so that the emblem fills its box. */}
      <Image src={rankEmblemUrl(emblemOf(tier))} alt="" width={82} height={82} sizes="82px" className="size-full scale-[1.45] object-contain" />
    </span>
  );
}

/** "Diamant II · 64 LP", "Maître · 312 LP". Half a phone is too narrow for the line: the LP go under the rank there. */
function RankLine({ entry, className }: { entry: RankedEntry; className: string }) {
  return (
    <strong className={`max-sm:flex max-sm:flex-col ${className}`}>
      <span>{rankName(entry)}</span>
      <span className="max-sm:hidden"> · </span>
      <span>{text.lp(entry.lp)}</span>
    </strong>
  );
}

// Two cards share the width of a phone: less padding, and the emblem above the words.
const NARROW_CARD = "max-sm:p-4";
const NARROW_ROW = "max-sm:flex-col max-sm:items-start";

/** The main queue: emblem, rank, record over the season and its share of wins, written. */
function SoloCard({ entry }: { entry: RankedEntry | null }) {
  if (!entry) {
    return (
      <Card title={text.solo} className={NARROW_CARD}>
        <div className={`flex items-center gap-3 ${NARROW_ROW}`}>
          <Emblem tier={null} className="size-14" />
          <p className="text-ink-muted">{text.unranked}</p>
        </div>
      </Card>
    );
  }
  const winrate = winrateOf(entry.wins, entry.losses);
  return (
    <Card title={text.solo} className={NARROW_CARD}>
      <div className={`flex items-center gap-3 ${NARROW_ROW}`}>
        <Emblem tier={entry.tier} className="size-14" />
        <div className="flex min-w-0 flex-col gap-1">
          <RankLine entry={entry} className="font-display text-base font-semibold sm:text-lg" />
          <span className="text-[13px] text-ink-muted">
            <WinLoss wins={entry.wins} losses={entry.losses} />
            {winrate === null ? null : ` · ${formatPercent(winrate)}`}
          </span>
        </div>
      </div>
    </Card>
  );
}

/** The second queue, on one line. */
function FlexCard({ entry }: { entry: RankedEntry | null }) {
  return (
    <Card title={text.flex} className={NARROW_CARD}>
      <div className={`flex items-center gap-3 ${NARROW_ROW}`}>
        <Emblem tier={entry?.tier ?? null} className="size-9" />
        {entry ? (
          <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 sm:flex-1">
            <RankLine entry={entry} className="text-base font-semibold" />
            <span className="text-[13px] text-ink-muted">
              <WinLoss wins={entry.wins} losses={entry.losses} />
            </span>
          </div>
        ) : (
          <p className="text-ink-muted">{text.unranked}</p>
        )}
      </div>
    </Card>
  );
}

/** Side by side under 1024 px, one above the other in the left column of a wide screen. */
const GRID = "grid grid-cols-2 gap-4 lg:grid-cols-1";

export function RankedSkeleton() {
  // Two cards, laid out like the real ones: nothing moves when they arrive.
  return (
    <div className={GRID}>
      <SkeletonCard title={text.solo} rows={1} row="h-14" loading={text.title} />
      <SkeletonCard title={text.flex} rows={1} row="h-14" loading={text.title} />
    </div>
  );
}

/** The two ranked queues of the player, a card each. */
export async function RankedCards({ puuid, userId }: { puuid: string; userId: string }) {
  const ranked = await getRanked(puuid, userId);
  if (typeof ranked === "string") {
    return <ProblemCard title={text.title} problem={ranked} />;
  }
  return (
    // Side by side on a phone and a tablet, one under the other in the left column of a wide screen.
    <div className={GRID}>
      <SoloCard entry={ranked.solo} />
      <FlexCard entry={ranked.flex} />
    </div>
  );
}
