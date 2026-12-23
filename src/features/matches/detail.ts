import type { Champion, GameIcon } from "@/lib/ddragon";
import { profileHref } from "@/lib/riot-id";
import type { MatchPlayer, MatchRow } from "./types";

// What the detail of a match draws. Built on the server and handed to the client component that
// unfolds a row: names and images are already looked up, the browser asks for nothing.

export type DetailPlayer = {
  /** The player of the profile the match is listed on. */
  self: boolean;
  gameName: string;
  tagLine: string;
  /** Their profile, or `null` for a name the search would refuse. */
  href: string | null;
  /** Data Dragon id for the portrait, name in French when Data Dragon gave it. */
  champion: Champion;
  kills: number;
  deaths: number;
  assists: number;
  damage: number;
  items: number[];
  /** `null` for a spell or a rune Data Dragon does not name: an empty slot. */
  spells: [GameIcon | null, GameIcon | null];
  keystone: GameIcon | null;
  secondary: GameIcon | null;
};

export type DetailTeam = {
  side: "blue" | "red";
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  gold: number;
  players: DetailPlayer[];
};

export type MatchDetail = {
  remake: boolean;
  /** The most damage one player dealt: the full length of a damage bar. */
  maxDamage: number;
  teams: DetailTeam[];
};

export type Lookups = {
  champions: Map<number, Champion>;
  spells: Map<number, GameIcon>;
  runes: Map<number, GameIcon>;
};

const SIDES = [
  { teamId: 100, side: "blue" },
  { teamId: 200, side: "red" },
] as const;
const TEAM_SIZE = 5;

const sum = (players: MatchPlayer[], pick: (player: MatchPlayer) => number) => players.reduce((total, player) => total + pick(player), 0);

/**
 * The two teams of a match, blue side first. `null` when the players could not be read, or when
 * they do not form two teams of five at most, one winning and one losing (Arena and its pairs):
 * the row then has no detail.
 */
export function detailOf(match: MatchRow, puuid: string, { champions, spells, runes }: Lookups): MatchDetail | null {
  const players = match.players;
  if (!players) return null;
  const teams = SIDES.map(({ teamId, side }) => ({ side, members: players.filter((player) => player.teamId === teamId) }));
  const placed = teams.reduce((count, { members }) => count + members.length, 0);
  if (placed !== players.length || teams.some(({ members }) => members.length === 0 || members.length > TEAM_SIZE)) return null;
  // One side wins, whole, and the other loses: anything else is not a match between two teams (the first Arena, in pairs).
  const wins = teams.map(({ members }) => members.filter((player) => player.win).length === members.length);
  if (teams.some(({ members }, side) => !wins[side] && members.some((player) => player.win)) || wins[0] === wins[1]) return null;
  return {
    remake: match.remake,
    maxDamage: Math.max(...players.map((player) => player.damageToChampions)),
    teams: teams.map(({ side, members }, index) => ({
      side,
      win: wins[index] === true,
      kills: sum(members, (player) => player.kills),
      deaths: sum(members, (player) => player.deaths),
      assists: sum(members, (player) => player.assists),
      gold: sum(members, (player) => player.gold),
      players: members.map((player) => ({
        self: player.puuid === puuid,
        gameName: player.gameName,
        tagLine: player.tagLine,
        href: profileHref(player),
        champion: champions.get(player.championId) ?? { id: player.championName, name: player.championName },
        kills: player.kills,
        deaths: player.deaths,
        assists: player.assists,
        damage: player.damageToChampions,
        items: player.items,
        spells: [spells.get(player.summonerSpells[0]) ?? null, spells.get(player.summonerSpells[1]) ?? null],
        keystone: runes.get(player.keystone) ?? null,
        secondary: runes.get(player.secondaryStyle) ?? null,
      })),
    })),
  };
}
