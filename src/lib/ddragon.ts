// Data Dragon: Riot's public CDN for game assets. Nothing here is secret, and the URL
// builders are pure, so client components may import them.

import { cache } from "react";
import { readItemText, type ItemLine } from "@/lib/item-text";
import { isCount, isRecord } from "@/lib/read";

const CDN = "https://ddragon.leagueoflegends.com";
const LOCALE = "fr_FR";
const ONE_HOUR = 3600;
// Past this delay the fallbacks apply: a slow CDN must not hold a section on its skeleton.
const TIMEOUT_MS = 3_000;

/** Used when Data Dragon does not answer: slightly old images beat a broken page. */
export const FALLBACK_VERSION = "16.24.1";

/** Latest game version, e.g. `16.24.1`. Checked at most once an hour, read once per render. */
export const getGameVersion = cache(async (): Promise<string> => {
  try {
    const response = await fetch(`${CDN}/api/versions.json`, {
      next: { revalidate: ONE_HOUR },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return FALLBACK_VERSION;
    const versions: unknown = await response.json();
    const latest = Array.isArray(versions) ? versions[0] : undefined;
    return typeof latest === "string" && /^\d+\.\d+\.\d+$/.test(latest) ? latest : FALLBACK_VERSION;
  } catch {
    return FALLBACK_VERSION;
  }
});

/** `16.24.1` → `16.24`, the patch as players name it. */
export function patchLabel(version: string): string {
  return version.split(".").slice(0, 2).join(".");
}

export type Champion = {
  /** Data Dragon id, used in image URLs, e.g. `MonkeyKing`. */
  id: string;
  /** Display name in French, e.g. `Wukong`. */
  name: string;
};

/** A data file of a version, in French, or `null` when Data Dragon does not serve it in time. */
async function fetchData(version: string, file: string): Promise<unknown> {
  try {
    const response = await fetch(`${CDN}/cdn/${version}/data/${LOCALE}/${file}`, {
      next: { revalidate: ONE_HOUR },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? ((await response.json()) as unknown) : null;
  } catch {
    return null;
  }
}

const isName = (value: unknown): value is string => typeof value === "string" && value !== "";

/** The entries under `data` of a Data Dragon file; none when the file is missing or is not shaped as expected. */
function entries(payload: unknown): Record<string, unknown>[] {
  return isRecord(payload) && isRecord(payload.data) ? Object.values(payload.data).filter(isRecord) : [];
}

/**
 * Champions by their numeric key, the `championId` the backend returns. Masteries only carry
 * that key, so this is how they get a name and an image. Fetched and parsed once per render.
 * An empty map when Data Dragon fails: callers fall back to the champion id they already have.
 */
export const getChampionsByKey = cache(async (version: string): Promise<Map<number, Champion>> => {
  const champions = new Map<number, Champion>();
  for (const champion of entries(await fetchData(version, "champion.json"))) {
    const key = Number(champion.key);
    if (Number.isInteger(key) && isName(champion.id) && isName(champion.name)) {
      champions.set(key, { id: champion.id, name: champion.name });
    }
  }
  return champions;
});

/** A summoner spell or a rune: its French name, and the file of its image. */
export type GameIcon = { name: string; image: string };

// These go into image addresses: plain file names and folders only.
const SPELL_IMAGE = /^\w+\.png$/;
const RUNE_IMAGE = /^perk-images(\/\w+)+\.png$/;

/** Summoner spells by the numeric id a match carries. An empty map when Data Dragon fails: the detail shows empty slots. */
export const getSummonerSpells = cache(async (version: string): Promise<Map<number, GameIcon>> => {
  const spells = new Map<number, GameIcon>();
  for (const spell of entries(await fetchData(version, "summoner.json"))) {
    const key = Number(spell.key);
    const image = isRecord(spell.image) ? spell.image.full : undefined;
    if (Number.isInteger(key) && isName(spell.name) && isName(image) && SPELL_IMAGE.test(image)) {
      spells.set(key, { name: spell.name, image });
    }
  }
  return spells;
});

/** Rune trees and their keystones, by the numeric id a match carries. An empty map when Data Dragon fails. */
export const getRunes = cache(async (version: string): Promise<Map<number, GameIcon>> => {
  const runes = new Map<number, GameIcon>();
  const add = (rune: unknown) => {
    if (isRecord(rune) && Number.isInteger(rune.id) && isName(rune.name) && isName(rune.icon) && RUNE_IMAGE.test(rune.icon)) {
      runes.set(rune.id as number, { name: rune.name, image: rune.icon });
    }
  };
  const trees = await fetchData(version, "runesReforged.json");
  for (const tree of Array.isArray(trees) ? trees.filter(isRecord) : []) {
    add(tree);
    // The first row of a tree holds its keystones.
    const first: unknown = Array.isArray(tree.slots) ? tree.slots[0] : undefined;
    if (isRecord(first) && Array.isArray(first.runes)) first.runes.forEach(add);
  }
  return runes;
});

/** An item as its tip shows it: French name, price in the shop, and what it does. */
export type GameItem = {
  name: string;
  /** Full price; 0 for an item that is not bought (a trinket). */
  gold: number;
  /** Statistics and effects, line by line. */
  text: ItemLine[];
};

/** Items by the numeric id a match carries. An empty map when Data Dragon fails: the items stay, without a tip. */
export const getItems = cache(async (version: string): Promise<Map<number, GameItem>> => {
  const items = new Map<number, GameItem>();
  const payload = await fetchData(version, "item.json");
  // Unlike the other files, the id of an item is only the key of its entry.
  for (const [key, item] of isRecord(payload) && isRecord(payload.data) ? Object.entries(payload.data) : []) {
    const id = /^\d+$/.test(key) ? Number(key) : 0;
    if (id <= 0 || !isRecord(item) || !isName(item.name)) continue;
    // A few names carry the tags of a description, and a subtitle after a line break.
    const name = readItemText(item.name)[0]?.map((segment) => segment.text).join("");
    if (!name) continue;
    const gold = isRecord(item.gold) && isCount(item.gold.total) ? item.gold.total : 0;
    items.set(id, { name, gold, text: typeof item.description === "string" ? readItemText(item.description) : [] });
  }
  return items;
});

export function profileIconUrl(version: string, profileIconId: number): string {
  return `${CDN}/cdn/${version}/img/profileicon/${profileIconId}.png`;
}

/** `championId` is the Data Dragon id (`Champion.id`, or `championName` in a match), not the numeric key. */
export function championSquareUrl(version: string, championId: string): string {
  return `${CDN}/cdn/${version}/img/champion/${encodeURIComponent(championId)}.png`;
}

/** Returns `null` for an empty item slot (id 0). */
export function itemUrl(version: string, itemId: number): string | null {
  return itemId > 0 ? `${CDN}/cdn/${version}/img/item/${itemId}.png` : null;
}

/** `image` is the file name of a spell from `getSummonerSpells`. */
export function spellUrl(version: string, image: string): string {
  return `${CDN}/cdn/${version}/img/spell/${image}`;
}

/** `image` is the path of a rune from `getRunes`; rune images do not depend on the version. */
export function runeUrl(image: string): string {
  return `${CDN}/cdn/img/${image}`;
}
