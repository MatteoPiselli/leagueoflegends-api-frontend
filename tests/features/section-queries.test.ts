import { getChampionStats } from "@/features/champion-stats/queries";
import { getInsights } from "@/features/insights/queries";
import { getMasteries } from "@/features/masteries/queries";
import { getRanked } from "@/features/ranked/queries";
import { backendFetch } from "@/lib/backend";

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
      games: 2,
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
      summary: { ...stats, kda: null, streak: null },
      byRole: [{ ...stats, role: "MIDDLE" }],
      playedWith: [
        { puuid: "a", gameName: "Lumière", tagLine: "FR1", profileIconId: 4568, games: 8, wins: 5, winrate: 62.5 },
        // A backend that does not send the icon yet, or sends something else than a number.
        { puuid: "c", gameName: "Ancien", tagLine: "EUW", profileIconId: "../x", games: 3, wins: 1, winrate: 33.3 },
        { puuid: "b", gameName: "", tagLine: "", games: 2, wins: 1, winrate: 50 },
      ],
      playedWithGames: 40,
      byDay: [],
      updatedAt: "x",
    });

    await expect(getInsights(PUUID, "all", USER)).resolves.toEqual({
      summary: { games: 2, wins: 1, losses: 1, winrate: 50, kda: null, csPerMinute: 7.1 },
      byRole: [{ role: "MIDDLE", games: 2, winrate: 50 }],
      playedWith: [
        { puuid: "a", gameName: "Lumière", tagLine: "FR1", profileIconId: 4568, games: 8, wins: 5, winrate: 62.5 },
        { puuid: "c", gameName: "Ancien", tagLine: "EUW", profileIconId: null, games: 3, wins: 1, winrate: 33.3 },
      ],
      playedWithGames: 40,
    });
    expect(backend).toHaveBeenCalledWith(`/api/summoners/${PUUID}/insights?queue=all`, { userId: USER, timeoutMs: 25_000 });
  });

  it("does not show insights where a teammate won more games than were played", async () => {
    backend.mockResolvedValue({ summary: stats, byRole: [], playedWith: [{ puuid: "a", gameName: "Lumière", tagLine: "FR1", games: 2, wins: 3, winrate: 50 }] });

    await expect(getInsights(PUUID, "solo", USER)).resolves.toBe("unavailable");
  });

  it("does not show insights with a post it does not know", async () => {
    backend.mockResolvedValue({ summary: stats, byRole: [{ ...stats, role: "FILL" }], playedWith: [] });

    await expect(getInsights(PUUID, "solo", USER)).resolves.toBe("unavailable");
  });
});
