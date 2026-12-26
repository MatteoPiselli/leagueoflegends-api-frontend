import { readMatchRanks } from "@/features/matches/actions";
import { BackendError, backendFetch } from "@/lib/backend";
import { requireUser } from "@/lib/session";

jest.mock("server-only", () => ({}));
jest.mock("@/lib/session", () => ({ requireUser: jest.fn() }));
jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const backend = jest.mocked(backendFetch);
const user = jest.mocked(requireUser);
const USER = "discord:123456789012345678";
const MATCH = "EUW1_7654321098";
const gold = { tier: "GOLD", division: "I" };
/** What the browser may send in place of the arguments the action is typed with. */
const anything = (value: unknown) => value as never;

beforeEach(() => {
  backend.mockReset().mockResolvedValue({ matchId: MATCH, ranks: [gold, null, { tier: "MASTER", division: "I" }] });
  user.mockReset().mockResolvedValue({ userId: USER, name: "kazuya", avatarUrl: null, owner: false });
  jest.spyOn(console, "error").mockImplementation(() => {});
});

// Without it the calls of one test would still be counted in the next.
afterEach(() => jest.restoreAllMocks());

describe("readMatchRanks", () => {
  it("asks the backend for the ranks of the match, in the name of the user, and reads one for each player", async () => {
    await expect(readMatchRanks(MATCH, 3)).resolves.toEqual([{ tier: "GOLD", division: "I" }, null, { tier: "MASTER", division: null }]);

    expect(backend).toHaveBeenCalledTimes(1);
    expect(backend).toHaveBeenCalledWith(`/api/matches/${MATCH}/ranks`, { userId: USER });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("reads the ranks of a whole match, and of the smallest one", async () => {
    backend.mockResolvedValue({ ranks: Array.from({ length: 10 }, () => gold) });
    await expect(readMatchRanks(MATCH, 10)).resolves.toHaveLength(10);

    backend.mockResolvedValue({ ranks: [null] });
    await expect(readMatchRanks("EUW1_1", 1)).resolves.toEqual([null]);
    expect(backend).toHaveBeenLastCalledWith("/api/matches/EUW1_1/ranks", { userId: USER });
  });

  it.each<[string, unknown]>([
    ["an empty id", ""],
    ["an id without its number", "EUW1_"],
    ["an id of another region", "NA1_7654321098"],
    ["an id in lowercase", "euw1_7654321098"],
    ["an id that is too long", "EUW1_1234567890123456"],
    ["an id that walks out of its route", "EUW1_1/../../internal/access/entries"],
    ["an id followed by something else", "EUW1_1?x=1"],
    ["an id followed by a new line", "EUW1_1\n"],
    ["a PUUID", "p".repeat(78)],
    ["an id that is not a word", 7654321098],
    ["an id in a list", [MATCH]],
    ["an id in an object", { matchId: MATCH }],
    ["no id", undefined],
    ["a null id", null],
  ])("calls nothing for %s", async (_what, matchId) => {
    await expect(readMatchRanks(anything(matchId), 10)).resolves.toBeNull();

    expect(backend).not.toHaveBeenCalled();
  });

  it.each<[string, unknown]>([
    ["no player", 0],
    ["a negative number of players", -1],
    ["eleven players", 11],
    ["the sixteen players of an Arena", 16],
    ["half a player", 2.5],
    ["a number that is not one", Number.NaN],
    ["players without end", Number.POSITIVE_INFINITY],
    ["a number written as a word", "10"],
    ["no number", undefined],
    ["a null number", null],
    ["a list", [10]],
  ])("calls nothing for a match of %s", async (_what, players) => {
    await expect(readMatchRanks(MATCH, anything(players))).resolves.toBeNull();

    expect(backend).not.toHaveBeenCalled();
  });

  it.each<[string, unknown]>([
    ["no ranks", { matchId: MATCH }],
    ["nothing", null],
    ["a word", "ranks"],
    ["the list alone", [gold, null, gold]],
    ["ranks that are not a list", { ranks: { 0: gold } }],
    ["one rank short", { ranks: [gold, null] }],
    ["one rank too many", { ranks: [gold, null, gold, gold] }],
    ["a tier the game does not have", { ranks: [gold, { tier: "WOOD", division: "I" }, null] }],
    ["a division the game does not have", { ranks: [gold, null, { tier: "GOLD", division: "V" }] }],
    ["a rank written as a word", { ranks: ["GOLD I", null, gold] }],
    ["a missing entry", { ranks: [gold, undefined, gold] }],
  ])("has no ranks to give when the backend answers %s", async (_what, answer) => {
    backend.mockResolvedValue(answer);

    await expect(readMatchRanks(MATCH, 3)).resolves.toBeNull();
    expect(backend).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith("Match ranks read failed: unexpected answer from the backend");
  });

  it.each([
    new BackendError(404, "MATCH_NOT_FOUND", "No such match"),
    new BackendError(503, "RIOT_RATE_LIMITED", "Riot rate limit"),
    new BackendError(429, "RATE_LIMITED", "Too many requests"),
    new BackendError(502, "RIOT_UNAVAILABLE", "internal words"),
    new BackendError(504, "BACKEND_TIMEOUT", "too long"),
  ])("has no ranks to give when the backend fails (%p), and keeps its words for the log", async (error) => {
    backend.mockRejectedValue(error);

    await expect(readMatchRanks(MATCH, 3)).resolves.toBeNull();
    expect(console.error).toHaveBeenCalledWith(`Match ranks read failed: ${error.status} ${error.code}`);
  });

  it("lets through an error that is not one of the backend", async () => {
    backend.mockRejectedValue(new TypeError("boom"));

    await expect(readMatchRanks(MATCH, 3)).rejects.toThrow("boom");
  });

  it("does nothing for someone who may not use the app", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    await expect(readMatchRanks(MATCH, 3)).rejects.toThrow("REDIRECT /connexion");
    expect(backend).not.toHaveBeenCalled();
  });

  it("checks who asks before what is asked", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    // An argument it would refuse says nothing to someone who is not signed in.
    await expect(readMatchRanks("../x", 0)).rejects.toThrow("REDIRECT /connexion");
    expect(backend).not.toHaveBeenCalled();
  });
});
