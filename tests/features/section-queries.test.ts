import { getChampionStats } from "@/features/champion-stats/queries";
import { getInsights } from "@/features/insights/queries";
import { getMasteries } from "@/features/masteries/queries";
import { getMatches } from "@/features/matches/queries";
import { getRanked } from "@/features/ranked/queries";
import { backendFetch } from "@/lib/backend";
import { player as participant } from "../helpers/matches";

jest.mock("server-only", () => ({}));
jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const backend = jest.mocked(backendFetch);
const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
const stats = { games: 2, wins: 1, losses: 1, winrate: 50, kills: 3, deaths: 2, assists: 5, kda: 4, csPerMinute: 7.1 };

beforeEach(() => {
  backend.mockReset();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe("reads of the profile sections", () => {
  it("reads the ranking of a player", async () => {
    backend.mockResolvedValue({ solo: { queue: "solo", tier: "MASTER", division: "I", lp: 312, wins: 80, losses: 60, hotStreak: false }, flex: null, updatedAt: "x" });

    await expect(getRanked(PUUID, USER)).resolves.toEqual({ solo: { tier: "MASTER", division: null, lp: 312, wins: 80, losses: 60 }, flex: null });
    expect(backend).toHaveBeenCalledWith(`/api/summoners/${PUUID}/ranked`, { userId: USER });
  });

  it.each([
    [{ solo: null }],
    [{ solo: null, flex: { tier: "WOOD", division: "I", lp: 1, wins: 1, losses: 1 } }],
    [{ solo: null, flex: { tier: "GOLD", division: "V", lp: 1, wins: 1, losses: 1 } }],
    [{ solo: null, flex: { tier: "GOLD", division: "I", lp: -1, wins: 1, losses: 1 } }],
  ])("does not show a ranking it does not understand (%p)", async (answer) => {
    backend.mockResolvedValue(answer);

    await expect(getRanked(`${PUUID}x`, USER)).resolves.toBe("unavailable");
  });

  it("reads the masteries of a player", async () => {
    backend.mockResolvedValue({ champions: [{ championId: 103, level: 30, points: 412_345, lastPlayedAt: "x" }], updatedAt: "x" });

    await expect(getMasteries(PUUID, USER)).resolves.toEqual([{ championId: 103, level: 30, points: 412_345 }]);
    expect(backend).toHaveBeenCalledWith(`/api/summoners/${PUUID}/masteries`, { userId: USER });
  });

  it("does not show masteries with a champion that is not a number", async () => {
    backend.mockResolvedValue({ champions: [{ championId: "../x", points: 1 }] });

    await expect(getMasteries(`${PUUID}x`, USER)).resolves.toBe("unavailable");
  });

  it.each<[string, unknown]>([
    ["no list", { updatedAt: "x" }],
    ["a list that is not one", { champions: { 0: { championId: 103, level: 30, points: 1 } } }],
    ["a word", { champions: "Ahri" }],
    ["nothing", null],
  ])("does not show masteries that come with %s of champions", async (_what, answer) => {
    backend.mockResolvedValue(answer);

    await expect(getMasteries(`${PUUID}l`, USER)).resolves.toBe("unavailable");
  });

  it("does not show champion stats, nor insights, whose lists are not lists", async () => {
    backend.mockResolvedValue({ games: 2, champions: { 0: { ...stats, championId: 103, championName: "Ahri" } } });
    await expect(getChampionStats(`${PUUID}l`, "solo", USER)).resolves.toBe("unavailable");

    backend.mockResolvedValue({ summary: stats, byRole: "MIDDLE", playedWith: [] });
    await expect(getInsights(`${PUUID}l`, "solo", USER)).resolves.toBe("unavailable");

    backend.mockResolvedValue({ summary: stats, byRole: [] });
    await expect(getInsights(`${PUUID}m`, "solo", USER)).resolves.toBe("unavailable");
  });

  it("reads the champion stats of a queue, with time for Riot to serve the matches", async () => {
    backend.mockResolvedValue({ queue: "flex", games: 2, champions: [{ ...stats, championId: 103, championName: "Ahri" }], updatedAt: "x" });

    await expect(getChampionStats(PUUID, "flex", USER)).resolves.toEqual({
      champions: [{ games: 2, wins: 1, losses: 1, winrate: 50, kda: 4, csPerMinute: 7.1, championId: 103, championName: "Ahri" }],
    });
    expect(backend).toHaveBeenCalledWith(`/api/summoners/${PUUID}/champion-stats?queue=flex`, { userId: USER, timeoutMs: 15_000 });
  });

  it("does not show champion stats with a winrate out of range", async () => {
    backend.mockResolvedValue({ games: 2, champions: [{ ...stats, winrate: 150, championId: 103, championName: "Ahri" }] });

    await expect(getChampionStats(PUUID, "solo", USER)).resolves.toBe("unavailable");
  });

  it("reads the insights of a queue, without the teammates who have no name", async () => {
    backend.mockResolvedValue({
      queue: "all",
      summary: { ...stats, kda: null, streak: { result: "loss", count: 2 } },
      byRole: [{ ...stats, role: "MIDDLE" }],
      playedWith: [
        { puuid: "a", gameName: "Lumière", tagLine: "FR1", profileIconId: 4568, games: 8, wins: 5, winrate: 62.5 },
        // A backend that does not send the icon yet, or sends something else than a number.
        { puuid: "c", gameName: "Ancien", tagLine: "EUW", profileIconId: "../x", games: 3, wins: 1, winrate: 33.3 },
        { puuid: "b", gameName: "", tagLine: "", games: 2, wins: 1, winrate: 50 },
      ],
      byDay: [],
      updatedAt: "x",
    });

    await expect(getInsights(PUUID, "all", USER)).resolves.toEqual({
      summary: { games: 2, wins: 1, losses: 1, winrate: 50, kills: 3, deaths: 2, assists: 5, kda: null, csPerMinute: 7.1, streak: { result: "loss", count: 2 } },
      byRole: [{ role: "MIDDLE", games: 2, winrate: 50 }],
      playedWith: [
        { puuid: "a", gameName: "Lumière", tagLine: "FR1", profileIconId: 4568, games: 8, wins: 5, winrate: 62.5 },
        { puuid: "c", gameName: "Ancien", tagLine: "EUW", profileIconId: null, games: 3, wins: 1, winrate: 33.3 },
      ],
    });
    expect(backend).toHaveBeenCalledWith(`/api/summoners/${PUUID}/insights?queue=all`, { userId: USER, timeoutMs: 25_000 });
  });

  it("does not show insights where a teammate won more games than were played", async () => {
    backend.mockResolvedValue({ summary: stats, byRole: [], playedWith: [{ puuid: "a", gameName: "Lumière", tagLine: "FR1", games: 2, wins: 3, winrate: 50 }] });

    await expect(getInsights(PUUID, "solo", USER)).resolves.toBe("unavailable");
  });

  it.each([[undefined], [null], [{ result: "draw", count: 2 }], [{ result: "win", count: 0 }]])("shows insights without a streak it cannot read (%p)", async (streak) => {
    backend.mockResolvedValue({ summary: { ...stats, streak }, byRole: [], playedWith: [] });

    await expect(getInsights(`${PUUID}${JSON.stringify(streak)}`, "flex", USER)).resolves.toMatchObject({ summary: { games: 2, streak: null } });
  });

  it("does not show insights whose summary has no averages", async () => {
    backend.mockResolvedValue({ summary: { ...stats, kills: undefined }, byRole: [], playedWith: [] });

    await expect(getInsights(`${PUUID}k`, "flex", USER)).resolves.toBe("unavailable");
  });

  it("does not show insights with a post it does not know", async () => {
    backend.mockResolvedValue({ summary: stats, byRole: [{ ...stats, role: "FILL" }], playedWith: [] });

    await expect(getInsights(PUUID, "solo", USER)).resolves.toBe("unavailable");
  });

  describe("matches", () => {
    const player = participant({ puuid: PUUID, position: "MIDDLE" });
    const other = participant({ puuid: "other", championName: "Zed", teamId: 200, win: false, position: "MIDDLE" });
    const match = (over: Record<string, unknown> = {}) => ({
      matchId: "EUW1_1",
      queueId: 420,
      gameVersion: "16.24.1",
      startedAt: "2026-12-23T10:00:00.000Z",
      endedAt: "2026-12-23T10:28:14.000Z",
      durationSeconds: 1694,
      remake: false,
      // The backend says more of a player than the app reads.
      participants: [{ ...other, champLevel: 18 }, { ...player, champLevel: 16 }],
      ...over,
    });
    const row = { matchId: "EUW1_1", queueId: 420, endedAt: "2026-12-23T10:28:14.000Z", durationSeconds: 1694, remake: false, win: true, lpChange: null, championId: 103, championName: "Ahri", kills: 9, deaths: 2, assists: 7, cs: 231, visionScore: 22, items: [3089, 3020, 0, 0, 0, 0, 3363], players: [other, player], ranks: null };

    it("reads the matches of a queue as the player of the profile lived them", async () => {
      backend.mockResolvedValue({
        matches: [
          match({ lpChange: -18 }),
          // No LP when the backend is not sure of it.
          match({ matchId: "EUW1_2", lpChange: "22" }),
          // The player is not in this one: nothing of theirs to show.
          match({ matchId: "EUW1_3", participants: [{ ...player, puuid: "other" }] }),
        ],
        // A group that cannot be read is left out.
        lpGroups: [{ matchIds: ["EUW1_1"], lpChange: -18 }, { matchIds: ["EUW1_2", "EUW1_4"], lpChange: 3 }, { matchIds: [], lpChange: 3 }, { matchIds: ["EUW1_5"], lpChange: "3" }],
        hasMore: true,
        updatedAt: "x",
      });

      await expect(getMatches(PUUID, "solo", 30, USER)).resolves.toEqual({ hasMore: true, lpGroups: [{ matchIds: ["EUW1_1"], lpChange: -18 }, { matchIds: ["EUW1_2", "EUW1_4"], lpChange: 3 }], matches: [
        { ...row, lpChange: -18 },
        { ...row, matchId: "EUW1_2" },
      ] });
      expect(backend).toHaveBeenCalledWith(`/api/summoners/${PUUID}/matches?queue=solo&count=30`, { userId: USER, timeoutMs: 15_000 });
    });

    it("reads the ranks the backend keeps with a match, one for each of its players", async () => {
      backend.mockResolvedValue({
        matches: [
          // Master and above have no division; a player without a rank keeps their place.
          match({ ranks: [{ tier: "MASTER", division: "I" }, null] }),
          match({ matchId: "EUW1_2", ranks: [{ tier: "GOLD", division: "II" }, { tier: "IRON", division: "IV" }] }),
          // A detail nobody opened yet.
          match({ matchId: "EUW1_3" }),
          match({ matchId: "EUW1_4", ranks: null }),
        ],
      });

      const read = await getMatches(PUUID, "solo", 20, USER);

      expect(read).toMatchObject({ matches: [{ matchId: "EUW1_1" }, { matchId: "EUW1_2" }, { matchId: "EUW1_3" }, { matchId: "EUW1_4" }] });
      expect(typeof read === "string" ? read : read.matches.map((one) => one.ranks)).toEqual([
        [{ tier: "MASTER", division: null }, null],
        [{ tier: "GOLD", division: "II" }, { tier: "IRON", division: "IV" }],
        null,
        null,
      ]);
    });

    it.each<[string, unknown]>([
      ["one rank short", [{ tier: "GOLD", division: "I" }]],
      ["one rank too many", [{ tier: "GOLD", division: "I" }, null, null]],
      ["a tier the game does not have", [{ tier: "WOOD", division: "I" }, null]],
      ["a division the game does not have", [null, { tier: "GOLD", division: "V" }]],
      ["a rank written as a word", ["GOLD I", null]],
      ["something else than a list", { 0: null, 1: null }],
    ])("keeps the match, its detail too, without the ranks when they come with %s", async (_what, ranks) => {
      backend.mockResolvedValue({ matches: [match({ ranks })] });

      await expect(getMatches(PUUID, "flex", 20, USER)).resolves.toMatchObject({ matches: [{ ...row, ranks: null }] });
    });

    it("has no ranks for a match whose players could not be read, whatever comes with it", async () => {
      backend.mockResolvedValue({ matches: [match({ participants: [{ ...other, teamId: undefined }, player], ranks: [null, null] })] });

      await expect(getMatches(PUUID, "normal", 20, USER)).resolves.toMatchObject({ matches: [{ players: null, ranks: null }] });
    });

    it("has nothing more to offer when the backend does not say so", async () => {
      backend.mockResolvedValue({ matches: [], updatedAt: "x" });

      await expect(getMatches(PUUID, "flex", 20, USER)).resolves.toEqual({ matches: [], lpGroups: [], hasMore: false });
    });

    it.each([
      ["no list", null],
      ["a date that is not one", match({ endedAt: "hier" })],
      ["a remake that is not a yes or a no", match({ remake: "no" })],
      ["an item that is not a number", match({ participants: [{ ...player, items: ["../x"] }] })],
      ["too many items", match({ participants: [{ ...player, items: [1, 2, 3, 4, 5, 6, 7, 8] }] })],
      ["too few items", match({ participants: [{ ...player, items: [1055] }] })],
      ["a negative score", match({ participants: [{ ...player, kills: -1 }] })],
      ["a result that is not a yes or a no", match({ participants: [{ ...player, win: "yes" }] })],
    ])("does not show matches with %s", async (_what, wrong) => {
      backend.mockResolvedValue({ matches: wrong && [match(), wrong] });

      await expect(getMatches(PUUID, "all", 20, USER)).resolves.toBe("unavailable");
    });

    it.each([
      ["without a team", { ...other, teamId: undefined }],
      ["without a Riot ID", { ...other, gameName: undefined }],
      ["with a single summoner spell", { ...other, summonerSpells: [4] }],
      ["with a spell that is not a number", { ...other, summonerSpells: [4, "../x"] }],
      ["with a rune that is not a whole number", { ...other, keystone: 8112.5 }],
      ["with negative damage", { ...other, damageToChampions: -1 }],
      ["with gold that is not a number", { ...other, gold: "12480" }],
      ["with an item that is not a number", { ...other, items: ["../x", 0, 0, 0, 0, 0, 0] }],
      ["that is not an object", "other"],
    ])("keeps the row of a match, without its detail, when it has a player %s", async (_what, wrong) => {
      backend.mockResolvedValue({ matches: [match({ participants: [wrong, player] })] });

      await expect(getMatches(PUUID, "normal", 20, USER)).resolves.toMatchObject({ matches: [{ ...row, players: null }] });
    });

    it("reads the post of each player as Riot names it", async () => {
      backend.mockResolvedValue({ matches: [match({ participants: [{ ...other, position: "TOP" }, { ...player, position: "UTILITY" }] })] });

      const page = await getMatches(PUUID, "normal", 20, USER);

      expect(typeof page === "string" ? page : page.matches[0]?.players?.map((one) => one.position)).toEqual(["TOP", "UTILITY"]);
    });

    it.each<[string, unknown]>([
      ["missing", undefined],
      ["empty, as in a mode without posts", ""],
      ["null", null],
      ["a number", 2],
      ["a yes or a no", true],
      ["a list", ["MIDDLE"]],
      ["an object", { post: "MIDDLE" }],
    ])("keeps a player whose post is %s, without a post", async (_what, position) => {
      backend.mockResolvedValue({ matches: [match({ participants: [{ ...other, position }, player] })] });

      // The detail stays: a post is not worth losing the players of a match.
      await expect(getMatches(PUUID, "normal", 20, USER)).resolves.toMatchObject({ matches: [{ ...row, players: [{ ...other, position: "" }, player] }] });
    });

    it("keeps the row without its detail when what the detail needs is missing for the player of the profile", async () => {
      backend.mockResolvedValue({ matches: [match({ participants: [other, { ...player, gold: undefined }] })] });

      await expect(getMatches(PUUID, "normal", 30, USER)).resolves.toMatchObject({ matches: [{ ...row, players: null }] });
    });
  });
});
