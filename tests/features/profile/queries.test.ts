import { getSummoner } from "@/features/profile/queries";
import { BackendError, backendFetch } from "@/lib/backend";

jest.mock("server-only", () => ({}));
jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const backend = jest.mocked(backendFetch);
const USER = "discord:123456789012345678";
const summoner = { puuid: "p".repeat(78), gameName: "Mid Or Feed", tagLine: "FR1", profileIconId: 12, summonerLevel: 30, updatedAt: "2026-12-23T11:57:00.000Z" };

beforeEach(() => {
  backend.mockReset();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe("getSummoner", () => {
  it("reads the player by Riot ID, as the signed-in user", async () => {
    backend.mockResolvedValue(summoner);

    await expect(getSummoner("mid or feed", "fr1", USER)).resolves.toEqual(summoner);
    expect(backend).toHaveBeenCalledWith("/api/summoners/by-riot-id/mid%20or%20feed/fr1", { userId: USER });
  });

  it.each([
    [new BackendError(404, "SUMMONER_NOT_FOUND", "No EUW player with this Riot ID"), "notFound"],
    [new BackendError(503, "RIOT_RATE_LIMITED", "Riot rate limit"), "busy"],
    [new BackendError(429, "RATE_LIMITED", "Too many requests"), "busy"],
    [new BackendError(502, "RIOT_UNAVAILABLE", "Riot is down"), "unavailable"],
    [new BackendError(504, "BACKEND_TIMEOUT", "too long"), "unavailable"],
    // A route that does not exist is not a player that does not exist.
    [new BackendError(404, "NOT_FOUND", "Route not found"), "unavailable"],
  ])("says why the player cannot be shown (%p)", async (error, problem) => {
    backend.mockRejectedValue(error);

    await expect(getSummoner("Kazuya", "EUW", USER)).resolves.toBe(problem);
  });

  it("does not show an answer that is not a player", async () => {
    backend.mockResolvedValue({ ...summoner, profileIconId: "x" });

    await expect(getSummoner("Kazuya", "EU1", USER)).resolves.toBe("unavailable");
  });

  it("lets an unexpected error through", async () => {
    backend.mockRejectedValue(new TypeError("bug"));

    await expect(getSummoner("Kazuya", "EU2", USER)).rejects.toThrow("bug");
  });
});
