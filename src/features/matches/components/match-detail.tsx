import Image from "next/image";
import Link from "next/link";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { RiotName } from "@/components/ui/riot-name";
import { cn } from "@/lib/cn";
import { emblemOf, rankCrestUrl } from "@/lib/cdragon";
import { formatDecimal, formatKilo, formatPercent } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { rankName, type Rank } from "@/lib/rank";
import type { DetailPlayer, DetailTeam, MatchDetail } from "../detail";
import { resultOf } from "../results";
import type { MatchRanks } from "../types";
import { GameIconSlot } from "./game-icon";
import { Items } from "./items";

const matches = fr.profile.matches;
const text = matches.detail;

/** What stands under the name: the rank, "Non classé", a grey dash while it loads, nothing when it could not be read. */
type RankState = Rank | "unranked" | "loading" | "unknown";

function RankLine({ rank }: { rank: RankState }) {
  if (rank === "unknown") return null;
  if (rank === "loading") {
    // Said once for the whole detail, by `MatchDetailView`.
    return (
      <span aria-hidden="true" className="flex h-4 items-center">
        <span className="block h-2 w-12 rounded bg-line-strong" />
      </span>
    );
  }
  return (
    <span className="flex h-4 items-center gap-1 text-xs font-normal text-ink-muted">
      {/* An SVG of the game: served as it is, the optimizer has nothing to gain on it. */}
      <Image src={rankCrestUrl(emblemOf(rank === "unranked" ? null : rank.tier))} alt="" width={16} height={16} unoptimized className="size-4" />
      {rank === "unranked" ? fr.profile.ranked.unranked : rankName(rank)}
    </span>
  );
}

// On a phone a player is two lines, the same for the ten: each of these blocks is one. From 640 px
// the blocks are not drawn and their content joins the single line of the player.
const PHONE_LINE = "max-sm:flex max-sm:w-full max-sm:items-center max-sm:gap-3 sm:contents";

function Player({ player, rank, version, maxDamage }: { player: DetailPlayer; rank: RankState; version: string; maxDamage: number }) {
  // A bot has no Riot ID: a name alone, rather than a lone "#".
  const name = <span className="truncate">{player.gameName ? <RiotName gameName={player.gameName} tagLine={player.tagLine} /> : text.unnamed}</span>;
  // 44 px tall, so that a finger finds the link.
  const riotId = "flex min-h-11 min-w-0 flex-[1_1_140px] flex-col justify-center gap-1 text-[13px] font-semibold";
  return (
    <li className={cn("flex min-h-13 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-1 max-sm:py-2", player.self && "bg-self")}>
      <div className={PHONE_LINE}>
        <ChampionIcon version={version} championId={player.champion.id} size={32} className="size-8" />
        <span className="sr-only">{player.champion.name}</span>
        {/* Spells in the first column, the keystone and the second tree in the next. */}
        <span className="grid shrink-0 grid-flow-col grid-rows-2 gap-1">
          {player.spells.map((spell, slot) => (
            <GameIconSlot key={slot} kind="spell" icon={spell} version={version} size="detail" />
          ))}
          <GameIconSlot kind="keystone" icon={player.keystone} version={version} size="detail" />
          <GameIconSlot kind="tree" icon={player.secondary} version={version} size="detail" />
        </span>
        {player.href ? (
          // Nothing is asked of Riot for another player before a click.
          <Link href={player.href} prefetch={false} className={cn(riotId, "hover:text-ink-secondary")}>
            {name}
            <RankLine rank={rank} />
          </Link>
        ) : (
          <span className={riotId}>
            {name}
            <RankLine rank={rank} />
          </span>
        )}
        {/* Against the right edge on a phone, where the name takes the room left. */}
        <span className="flex shrink-0 flex-col gap-1 text-[13px] font-semibold max-sm:items-end sm:w-21">
          {matches.score(player.kills, player.deaths, player.assists)}
          {player.killParticipation === null ? null : <span className="text-xs font-normal text-ink-muted">{matches.kp(formatPercent(player.killParticipation))}</span>}
        </span>
      </div>
      <div className={PHONE_LINE}>
        <span className="flex w-16 shrink-0 flex-col gap-1 text-[13px]">
          {matches.cs(player.cs)}
          <span className="text-xs text-ink-muted">{matches.csRate(formatDecimal(player.csPerMinute))}</span>
        </span>
        <span className="flex items-center gap-2 max-sm:min-w-0 max-sm:flex-1 sm:w-38 sm:shrink-0">
          <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded bg-track">
            <span className="block h-full bg-damage" style={{ width: `${maxDamage > 0 ? (player.damage / maxDamage) * 100 : 0}%` }} />
          </span>
          <span className="w-11 text-right text-xs text-ink-secondary">
            {formatKilo(player.damage)}
            <span className="sr-only">{text.damage}</span>
          </span>
        </span>
        <Items version={version} items={player.items} size="detail" />
      </div>
    </li>
  );
}

function Team({ team, remake, version, maxDamage, rankOf }: { team: DetailTeam; remake: boolean; version: string; maxDamage: number; rankOf: (player: DetailPlayer) => RankState }) {
  const result = resultOf({ remake, win: team.win });
  const label = text.team(result.label, text.sides[team.side]);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1 pb-1">
        <strong className={cn("text-sm font-semibold", result.ink)}>{label}</strong>
        <span className="text-xs text-ink-muted">{text.totals(matches.score(team.kills, team.deaths, team.assists), formatKilo(team.gold))}</span>
      </div>
      <ul aria-label={label} className="flex flex-col gap-1">
        {team.players.map((player, index) => (
          <Player key={index} player={player} rank={rankOf(player)} version={version} maxDamage={maxDamage} />
        ))}
      </ul>
    </div>
  );
}

type MatchDetailViewProps = {
  detail: MatchDetail;
  version: string;
  /** The ranks of the players, once known; `null` before, or when they could not be read. */
  ranks: MatchRanks | null;
  /** The ranks are being asked for. */
  loading: boolean;
};

/** The two teams of a match, one under the other. Drawn by the client component that unfolds a row. */
export function MatchDetailView({ detail, version, ranks, loading }: MatchDetailViewProps) {
  const rankOf = (player: DetailPlayer): RankState => (ranks ? (ranks[player.index] ?? "unranked") : loading ? "loading" : "unknown");
  return (
    <div className="flex flex-col gap-4">
      {/* Always there, so that a screen reader hears it fill: one announcement for the ten players. */}
      <span role="status" className="sr-only">
        {loading && !ranks ? text.ranksLoading : null}
      </span>
      {detail.teams.map((team) => (
        <Team key={team.side} team={team} remake={detail.remake} version={version} maxDamage={detail.maxDamage} rankOf={rankOf} />
      ))}
    </div>
  );
}
