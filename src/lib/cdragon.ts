// CommunityDragon: a public mirror of the game client's files, for the images Data Dragon does
// not carry (rank emblems, mastery crests). Pure URL builders: nothing here is secret.
// Listing of a folder: https://raw.communitydragon.org/json/latest/<folder>/

const CDN = "https://raw.communitydragon.org/latest";

/** Lowercase names of the emblem files: the ten tiers, and `unranked`. */
export type RankEmblem = "iron" | "bronze" | "silver" | "gold" | "platinum" | "emerald" | "diamond" | "master" | "grandmaster" | "challenger" | "unranked";

/** The emblem file of a tier as Riot writes it (`GOLD`), or the one of a player without a rank. */
export function emblemOf(tier: Uppercase<Exclude<RankEmblem, "unranked">> | null): RankEmblem {
  return tier ? (tier.toLowerCase() as RankEmblem) : "unranked";
}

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

/** The small crest of a tier, drawn for lists: an SVG that stays sharp at 16 px. */
export function rankCrestUrl(emblem: RankEmblem): string {
  return `${CDN}/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/${emblem}.svg`;
}

/** The post of a player as Riot writes it. */
export type Post = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";

/** The gold icon of a post in the game client: an SVG of 34 px, its file named after the post. */
export function postIconUrl(post: Post): string {
  return `${CDN}/plugins/rcp-fe-lol-static-assets/global/default/svg/position-${post.toLowerCase()}.svg`;
}

/** On the sheet of `statIconsUrl`: the side of a cell, of the drawing in its top left corner, and the size of the sheet. */
export const STAT_ICONS = { cell: 24, drawing: 20, width: 256, height: 512 } as const;

/**
 * The sheet of small icons the game client sets in its texts (statistics, currencies…), in cells
 * of 24 px. Tied to one patch: where an icon sits on the sheet may change with a later one.
 */
export const statIconsUrl = "https://raw.communitydragon.org/16.24/game/assets/ux/fonts/texticons.png";
