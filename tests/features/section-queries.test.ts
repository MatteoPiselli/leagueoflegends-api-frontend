import { getChampionStats } from "@/features/champion-stats/queries";
import { getInsights } from "@/features/insights/queries";
import { getMasteries } from "@/features/masteries/queries";
import { getMatch, getMatches } from "@/features/matches/queries";
import { getRanked } from "@/features/ranked/queries";
import { BackendError, backendFetch } from "@/lib/backend";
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
    const player = participant({ puuid: PUUID });
    const other = participant({ puuid: "other", championName: "Zed", teamId: 200, win: false });
    const match = (over: Record<string, unknown> = {}) => ({
      matchId: "EUW1_1",
      queueId: 420,
      gameVersion: "16.24.1",
      startedAt: "2026-12-23T10:00:00.000Z",
      endedAt: "2026-12-23T10:28:14.000Z",
      durationSeconds: 1694,
      remake: false,
      // The backend says more of a player than the app reads.
      participants: [{ ...other, teamPosition: "MIDDLE" }, { ...player, teamPosition: "MIDDLE" }],
      ...over,
    });
    const row = { matchId: "EUW1_1", queueId: 420, endedAt: "2026-12-23T10:28:14.000Z", durationSeconds: 1694, remake: false, win: true, lpChange: null, championId: 103, championName: "Ahri", kills: 9, deaths: 2, assists: 7, cs: 231, visionScore: 22, items: [3089, 3020, 0, 0, 0, 0, 3363], players: [other, player] };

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

    it("keeps the row without its detail when what the detail needs is missing for the player of the profile", async () => {
      backend.mockResolvedValue({ matches: [match({ participants: [other, { ...player, gold: undefined }] })] });

      await expect(getMatches(PUUID, "normal", 30, USER)).resolves.toMatchObject({ matches: [{ ...row, players: null }] });
    });

    describe("a match alone", () => {
      it("reads the match of a link as the player of the profile lived it", async () => {
        backend.mockResolvedValue(match({ lpChange: 22 }));

        await expect(getMatch("EUW1_1", PUUID, USER)).resolves.toEqual({ ...row, lpChange: 22 });
        expect(backend).toHaveBeenCalledWith("/api/matches/EUW1_1", { userId: USER });
      });

      it("keeps a match alone without its detail when one of its players cannot be read", async () => {
        backend.mockResolvedValue(match({ matchId: "EUW1_2", participants: [{ ...other, gold: "12480" }, player] }));

        await expect(getMatch("EUW1_2", PUUID, USER)).resolves.toEqual({ ...row, matchId: "EUW1_2", players: null });
      });

      it("reads as not found a match the player did not play", async () => {
        backend.mockResolvedValue(match({ matchId: "EUW1_3", participants: [other] }));

        await expect(getMatch("EUW1_3", PUUID, USER)).resolves.toBe("notFound");
        // Nothing went wrong: the logs stay quiet.
        expect(console.error).not.toHaveBeenCalledWith(expect.stringContaining("Match read failed"));
      });

      it.each([
        ["an answer that is not a match", null],
        ["a date that is not one", match({ endedAt: "hier" })],
        ["no players", match({ participants: undefined })],
        ["a negative score for the player", match({ participants: [other, { ...player, deaths: -1 }] })],
      ])("does not show a match alone with %s", async (what, wrong) => {
        backend.mockResolvedValue(wrong);

        await expect(getMatch(`EUW1_4${what.length}`, PUUID, USER)).resolves.toBe("unavailable");
      });

      it.each([
        // A match the backend does not have: the link leads nowhere, which is not a failure.
        [new BackendError(404, "MATCH_NOT_FOUND", "No such match"), "notFound"],
        [new BackendError(429, "RATE_LIMITED", "Too many requests"), "busy"],
        [new BackendError(502, "RIOT_RATE_LIMITED", "Riot says wait"), "busy"],
        [new BackendError(503, "RIOT_UNAVAILABLE", "Riot is down"), "unavailable"],
        // A link to a match that Riot does not know either.
        [new BackendError(404, "MATCH_NOT_FOUND", "No such match"), "notFound"],
      ])("says why a match alone cannot be shown (%p)", async (error, problem) => {
        backend.mockRejectedValue(error);

        await expect(getMatch(`EUW1_5${error.status}`, PUUID, USER)).resolves.toBe(problem);
      });
    });
  });
});
