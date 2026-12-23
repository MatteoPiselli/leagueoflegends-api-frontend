import Image from "next/image";
import Link from "next/link";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { RiotName } from "@/components/ui/riot-name";
import { cn } from "@/lib/cn";
import { runeUrl, spellUrl, type GameIcon } from "@/lib/ddragon";
import { formatKilo } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import type { DetailPlayer, DetailTeam, MatchDetail } from "../detail";
import { resultOf } from "../results";
import { Items } from "./items";

const matches = fr.profile.matches;
const text = matches.detail;

/** A spell or a rune in its 14 px slot; the slot stays, empty, for one Data Dragon does not name. */
function Icon({ icon, url, round }: { icon: GameIcon | null; url: string | null; round?: boolean }) {
  return (
    <span className={cn("block size-3.5 overflow-hidden bg-line-strong", round ? "rounded-full" : "rounded-[3px]")}>
      {icon && url ? <Image src={url} alt={icon.name} title={icon.name} width={14} height={14} sizes="14px" className="size-full" /> : null}
    </span>
  );
}

function Player({ player, version, maxDamage }: { player: DetailPlayer; version: string; maxDamage: number }) {
  // A bot has no Riot ID: a name alone, rather than a lone "#".
  const name = <span className="truncate">{player.gameName ? <RiotName gameName={player.gameName} tagLine={player.tagLine} /> : text.unnamed}</span>;
  // As tall as the row, so that a finger finds the link.
  const riotId = "flex min-h-10 min-w-0 flex-[1_1_140px] items-center text-[13px] font-semibold";
  return (
    <li className={cn("flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-0.5", player.self && "bg-self")}>
      <ChampionIcon version={version} championId={player.champion.id} size={32} className="size-8 rounded-lg" />
      <span className="sr-only">{player.champion.name}</span>
      {/* Spells in the first column, the keystone and the second tree in the next. */}
      <span className="grid shrink-0 grid-flow-col grid-rows-2 gap-1">
        {player.spells.map((spell, slot) => (
          <Icon key={slot} icon={spell} url={spell && spellUrl(version, spell.image)} />
        ))}
        <Icon icon={player.keystone} url={player.keystone && runeUrl(player.keystone.image)} round />
        <Icon icon={player.secondary} url={player.secondary && runeUrl(player.secondary.image)} round />
      </span>
      {player.href ? (
        // Nothing is asked of Riot for another player before a click.
        <Link href={player.href} prefetch={false} className={cn(riotId, "hover:text-white")}>
          {name}
        </Link>
      ) : (
        <span className={riotId}>{name}</span>
      )}
      <span className="w-21 shrink-0 text-[13px] font-semibold">{matches.score(player.kills, player.deaths, player.assists)}</span>
      <span className="flex w-37.5 shrink-0 items-center gap-2">
        <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded bg-track">
          <span className="block h-full bg-damage" style={{ width: `${maxDamage > 0 ? (player.damage / maxDamage) * 100 : 0}%` }} />
        </span>
        <span className="w-11 text-right text-xs text-ink-secondary">
          {formatKilo(player.damage)}
          <span className="sr-only">{text.damage}</span>
        </span>
      </span>
      <Items version={version} items={player.items} size="detail" />
    </li>
  );
}

function Team({ team, remake, version, maxDamage }: { team: DetailTeam; remake: boolean; version: string; maxDamage: number }) {
  const result = resultOf({ remake, win: team.win });
  const label = text.team(result.label, text.sides[team.side]);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3 px-1 pb-1.5">
        <strong className={cn("text-sm", result.ink)}>{label}</strong>
        <span className="text-xs text-ink-muted">{text.totals(matches.score(team.kills, team.deaths, team.assists), formatKilo(team.gold))}</span>
      </div>
      <ul aria-label={label} className="flex flex-col gap-1">
        {team.players.map((player, index) => (
          <Player key={index} player={player} version={version} maxDamage={maxDamage} />
        ))}
      </ul>
    </div>
  );
}

/** The two teams of a match, one under the other. Drawn by the client component that unfolds a row. */
export function MatchDetailView({ detail, version }: { detail: MatchDetail; version: string }) {
  return (
    <div className="flex flex-col gap-4">
      {detail.teams.map((team) => (
        <Team key={team.side} team={team} remake={detail.remake} version={version} maxDamage={detail.maxDamage} />
      ))}
    </div>
  );
}
