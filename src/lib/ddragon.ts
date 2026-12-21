// Data Dragon: Riot's public CDN for game assets. Nothing here is secret, and the URL
// builders are pure, so client components may import them.

import { cache } from "react";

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

/**
 * Champions by their numeric key, the `championId` the backend returns. Masteries only carry
 * that key, so this is how they get a name and an image. Fetched and parsed once per render.
 */
export const getChampionsByKey = cache(async (version: string): Promise<Map<number, Champion>> => {
  const champions = new Map<number, Champion>();
  try {
    const response = await fetch(`${CDN}/cdn/${version}/data/${LOCALE}/champion.json`, {
      next: { revalidate: ONE_HOUR },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return champions;
    const payload = (await response.json()) as { data?: Record<string, { key?: string; id?: string; name?: string }> };
    for (const champion of Object.values(payload.data ?? {})) {
      const key = Number(champion.key);
      if (Number.isInteger(key) && champion.id && champion.name) {
        champions.set(key, { id: champion.id, name: champion.name });
      }
    }
  } catch {
    // An empty map: callers fall back to the champion id they already have.
  }
  return champions;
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
