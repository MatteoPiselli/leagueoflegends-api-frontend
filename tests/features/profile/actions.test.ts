import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { refreshProfile } from "@/features/profile/actions";
import { BackendError, backendFetch } from "@/lib/backend";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

jest.mock("server-only", () => ({}));
jest.mock("next/cache", () => ({ refresh: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn((path: string) => {
    throw new Error(`REDIRECT ${path}`);
  }),
}));
jest.mock("@/lib/session", () => ({ requireUser: jest.fn() }));
jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const backend = jest.mocked(backendFetch);
const user = jest.mocked(requireUser);
const redraw = jest.mocked(refresh);
const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
const NOW = Date.parse("2026-12-23T12:00:00.000Z");
const none = { message: null, failed: false };
const text = fr.profile.refresh;

const form = (fields: Record<string, string> = {}) => {
  const data = new FormData();
  Object.entries({ puuid: PUUID, gameName: "Kazuya", tagLine: "EUW", updatedAt: "2026-12-23T09:00:00.000Z", ...fields }).forEach(([name, value]) => data.set(name, value));
  return data;
};
const answer = (updatedAt: string, extra: Record<string, unknown> = {}) => ({
  summoner: { puuid: PUUID, gameName: "Kazuya", tagLine: "EUW", profileIconId: 1, summonerLevel: 412, updatedAt, ...extra },
  ranked: {},
  masteries: {},
});

beforeEach(() => {
  backend.mockReset().mockResolvedValue(answer("2026-12-23T12:00:01.000Z"));
  redraw.mockClear();
  jest.mocked(redirect).mockClear();
  user.mockReset().mockResolvedValue({ userId: USER, name: "kazuya", avatarUrl: null, owner: false });
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(Date, "now").mockReturnValue(NOW);
});

afterEach(() => jest.restoreAllMocks());

describe("refreshProfile", () => {
  it("has the backend read the player again, with time to do it, then redraws the page", async () => {
    await expect(refreshProfile(none, form())).resolves.toEqual(none);

    expect(backend).toHaveBeenCalledWith(`/api/summoners/${PUUID}/refresh`, { method: "POST", userId: USER, timeoutMs: 40_000 });
    expect(redraw).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["2026-12-23T11:59:58.000Z", 2],
    ["2026-12-23T11:59:10.000Z", 2],
    ["2026-12-23T11:58:30.000Z", 1],
    // Clocks a little apart: neither "0 min" nor "3 min".
    ["2026-12-23T11:57:55.000Z", 1],
    ["2026-12-23T12:00:04.000Z", 2],
  ])("says when to come back if the player comes back as the page had them (%s)", async (updatedAt, minutes) => {
    backend.mockResolvedValue(answer(updatedAt));

    await expect(refreshProfile(none, form({ updatedAt }))).resolves.toEqual({ message: text.tooSoon(minutes), failed: false });
    // Ranks or matches older than the player may have been read again: the message stays true.
    expect(redraw).toHaveBeenCalledTimes(1);
  });

  it("follows a player who changed their Riot ID", async () => {
    backend.mockResolvedValue(answer("2026-12-23T12:00:01.000Z", { gameName: "Jin Kazama", tagLine: "TK8" }));

    await expect(refreshProfile(none, form())).rejects.toThrow("REDIRECT /summoner/Jin%20Kazama-TK8");
  });

  it("stays on the page when only the case of the Riot ID differs", async () => {
    await expect(refreshProfile(none, form({ gameName: "kazuya", tagLine: "euw" }))).resolves.toEqual(none);
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each([
    [new BackendError(404, "SUMMONER_NOT_FOUND", "No EUW player with this PUUID"), text.problems.notFound],
    [new BackendError(503, "RIOT_RATE_LIMITED", "Riot rate limit"), text.problems.busy],
    [new BackendError(429, "RATE_LIMITED", "Too many requests"), text.problems.busy],
    [new BackendError(502, "RIOT_UNAVAILABLE", "internal words"), text.problems.unavailable],
    [new BackendError(504, "BACKEND_TIMEOUT", "too long"), text.problems.unavailable],
  ])("says so in French when the backend fails (%p), and shows what was saved", async (error, message) => {
    backend.mockRejectedValue(error);

    await expect(refreshProfile(none, form())).resolves.toEqual({ message, failed: true });
    expect(redraw).toHaveBeenCalledTimes(1);
    // The status and the code for the log, never the words of the backend.
    expect(jest.mocked(console.error).mock.calls).toEqual([[`Profile refresh failed: ${error.status} ${error.code}`]]);
  });

  it("lets through an error that is not one of the backend, without redrawing the page", async () => {
    backend.mockRejectedValue(new TypeError("boom"));

    await expect(refreshProfile(none, form())).rejects.toThrow("boom");
    expect(redraw).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([{ puuid: "../../internal/access/entries" }, { puuid: "" }, { puuid: "short" }])("calls nothing for a form it does not understand (%p)", async (fields) => {
    await expect(refreshProfile(none, form(fields))).resolves.toEqual({ message: text.failed, failed: true });
    expect(backend).not.toHaveBeenCalled();
  });

  it("calls nothing for a form whose PUUID is a file, or is missing", async () => {
    const withFile = form();
    withFile.set("puuid", new Blob([PUUID]), "puuid.txt");
    const without = form();
    without.delete("puuid");

    await expect(refreshProfile(none, withFile)).resolves.toEqual({ message: text.failed, failed: true });
    await expect(refreshProfile(none, without)).resolves.toEqual({ message: text.failed, failed: true });
    expect(backend).not.toHaveBeenCalled();
  });

  it("takes a field that is missing, or is a file, for an empty one", async () => {
    // No date to compare: the player is shown without a word about coming back later.
    const noDate = form();
    noDate.delete("updatedAt");
    await expect(refreshProfile(none, noDate)).resolves.toEqual(none);

    // No Riot ID to compare: the address follows the player the backend names.
    const noName = form();
    noName.set("gameName", new Blob(["Kazuya"]), "name.txt");
    await expect(refreshProfile(none, noName)).rejects.toThrow("REDIRECT /summoner/Kazuya-EUW");
  });

  it("fails without a redirect when the answer is not a player", async () => {
    backend.mockResolvedValue({ summoner: { gameName: "x" } });

    await expect(refreshProfile(none, form())).resolves.toEqual({ message: text.failed, failed: true });
    expect(redirect).not.toHaveBeenCalled();
    // The backend may have saved everything all the same.
    expect(redraw).toHaveBeenCalledTimes(1);
  });

  it("does nothing for someone who may not use the app", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    await expect(refreshProfile(none, form())).rejects.toThrow("REDIRECT /connexion");
    expect(backend).not.toHaveBeenCalled();
  });
});
