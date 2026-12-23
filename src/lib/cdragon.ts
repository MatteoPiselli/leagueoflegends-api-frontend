// CommunityDragon: a public mirror of the game client's files, for the images Data Dragon does
// not carry (rank emblems, mastery crests). Pure URL builders: nothing here is secret.
// Listing of a folder: https://raw.communitydragon.org/json/latest/<folder>/

const CDN = "https://raw.communitydragon.org/latest";

/** Lowercase names of the emblem files: the ten tiers, and `unranked`. */
export type RankEmblem = "iron" | "bronze" | "silver" | "gold" | "platinum" | "emerald" | "diamond" | "master" | "grandmaster" | "challenger" | "unranked";

/** A 500 px square; the emblem itself fills about two thirds of it. */
export function rankEmblemUrl(emblem: RankEmblem): string {
  return `${CDN}/plugins/rcp-fe-lol-shared-components/global/default/images/${emblem}.png`;
}

/** The crests that exist: one below level 4, one per level from 4 to 9, one from 10 up. */
export function masteryCrestLevel(level: number): number {
  return level < 4 ? 0 : Math.min(Math.trunc(level), 10);
}

/** A 256 px square. */
export function masteryCrestUrl(level: number): string {
  return `${CDN}/game/assets/ux/mastery/legendarychampionmastery/masterycrest_level${masteryCrestLevel(level)}.png`;
}
