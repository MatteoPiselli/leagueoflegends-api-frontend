import { readGameStats } from "@/lib/game-stats";

const stats = { games: 6, wins: 4, losses: 2, winrate: 66.7, kda: 3.84, csPerMinute: 8.1 };

describe("readGameStats", () => {
  it("keeps the six figures and nothing else", () => {
    expect(readGameStats({ ...stats, championId: 103, kills: 9 })).toEqual(stats);
  });

  it("keeps a ratio of null: the player never died", () => {
    expect(readGameStats({ ...stats, kda: null })).toEqual({ ...stats, kda: null });
  });

  it("takes figures of zero, and a winrate of a hundred", () => {
    const none = { games: 0, wins: 0, losses: 0, winrate: 0, kda: 0, csPerMinute: 0 };

    expect(readGameStats(none)).toEqual(none);
    expect(readGameStats({ ...stats, winrate: 100 })).toEqual({ ...stats, winrate: 100 });
  });

  it.each<[string, Record<string, unknown>]>([
    ["no games", { games: undefined }],
    ["games that are not a whole number", { games: 2.5 }],
    ["negative games", { games: -1 }],
    ["games written as a word", { games: "6" }],
    ["wins that are not a whole number", { wins: 1.5 }],
    ["no wins", { wins: null }],
    ["negative losses", { losses: -2 }],
    ["losses that are not a number", { losses: Number.NaN }],
    ["no winrate", { winrate: undefined }],
    ["a negative winrate", { winrate: -1 }],
    ["a winrate over a hundred", { winrate: 100.1 }],
    ["a winrate without end", { winrate: Number.POSITIVE_INFINITY }],
    ["a winrate written as a word", { winrate: "66,7" }],
    ["no minions per minute", { csPerMinute: undefined }],
    ["negative minions per minute", { csPerMinute: -0.1 }],
    ["minions per minute that are not a number", { csPerMinute: Number.NaN }],
    ["no ratio", { kda: undefined }],
    ["a negative ratio", { kda: -1 }],
    ["a ratio without end", { kda: Number.POSITIVE_INFINITY }],
    ["a ratio written as a word", { kda: "parfait" }],
  ])("reads nothing from stats with %s", (_what, wrong) => {
    expect(readGameStats({ ...stats, ...wrong })).toBeNull();
  });

  it("reads nothing from an empty answer", () => {
    expect(readGameStats({})).toBeNull();
  });
});
