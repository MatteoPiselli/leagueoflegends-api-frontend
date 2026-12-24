import { getEsport } from "@/features/esport/queries";
import { BackendError, backendFetch } from "@/lib/backend";

jest.mock("@/lib/backend", () => ({
  ...jest.requireActual<typeof import("@/lib/backend")>("@/lib/backend"),
  backendFetch: jest.fn(),
}));

const fetchMock = jest.mocked(backendFetch);
const USER = "discord:123456789012345678";
const NOW = Date.parse("2026-06-10T16:10:00.000Z");

const team = (name: string, code: string | null, gameWins: number | null = null, outcome: "win" | "loss" | null = null) => ({
  name,
  code,
  image: null,
  gameWins,
  outcome,
});
const match = (id: string, startTime: string, league = "lec") => ({
  id,
  league,
  startTime,
  state: "unstarted",
  blockName: null,
  bestOf: 3,
  teams: [team("G2 Esports", "G2"), team("Fnatic", "FNC")],
});
const schedule = (parts: Record<string, unknown> = {}) => ({
  league: "lec",
  upcoming: [],
  results: [],
  stale: false,
  updatedAt: "2026-06-10T16:05:00.000Z",
  ...parts,
});
const unavailable = new BackendError(503, "ESPORT_UNAVAILABLE", "down");

/** Answers by path; a missing path fails like a source that is down. */
function backend(answers: Record<string, unknown>) {
  fetchMock.mockImplementation(async (path) => {
    if (path in answers) return answers[path];
    throw unavailable;
  });
}

// `getEsport` is cached per request by React: outside a request each call runs again.
const read = (key: Parameters<typeof getEsport>[0] = "lec") => getEsport(key, USER);

beforeEach(() => {
  fetchMock.mockReset();
  jest.spyOn(Date, "now").mockReturnValue(NOW);
  jest.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe("getEsport", () => {
  it("asks the backend for the schedule of the league, and nothing else, as the signed-in user", async () => {
    backend({ "/api/esport/lec/schedule": schedule() });

    await read();

    expect(fetchMock.mock.calls.map(([path, options]) => [path, options?.userId])).toEqual([["/api/esport/lec/schedule", USER]]);
  });

  it("returns the matches without the fields the block does not show", async () => {
    backend({ "/api/esport/lec/schedule": schedule({ upcoming: [match("next", "2026-06-12T16:00:00.000Z")] }) });

    expect(await read()).toEqual({
      upcoming: [
        {
          id: "next",
          league: "lec",
          startTime: "2026-06-12T16:00:00.000Z",
          bestOf: 3,
          teams: [
            { name: "G2 Esports", code: "G2", image: null, gameWins: null, outcome: null },
            { name: "Fnatic", code: "FNC", image: null, gameWins: null, outcome: null },
          ],
        },
      ],
      results: [],
      staleSince: null,
    });
  });

  it("answers null when the schedule does not answer, and says why in the log", async () => {
    backend({});

    expect(await read()).toBeNull();
    expect(console.warn).toHaveBeenCalledWith("[esport] /api/esport/lec/schedule: 503 ESPORT_UNAVAILABLE");
  });

  it("asks for the four international events", async () => {
    backend({});

    await read("international");

    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual([
      "/api/esport/worlds/schedule",
      "/api/esport/msi/schedule",
      "/api/esport/first_stand/schedule",
      "/api/esport/ewc/schedule",
    ]);
  });

  it("merges the international events, in order of date", async () => {
    backend({
      "/api/esport/worlds/schedule": schedule({
        upcoming: [match("w2", "2026-06-20T10:00:00.000Z", "worlds")],
        results: [match("w1", "2026-06-01T10:00:00.000Z", "worlds")],
      }),
      "/api/esport/msi/schedule": schedule({
        upcoming: [match("m2", "2026-06-15T10:00:00.000Z", "msi")],
        results: [match("m1", "2026-06-05T10:00:00.000Z", "msi")],
      }),
      "/api/esport/first_stand/schedule": schedule({ results: [match("f1", "2026-03-22T13:00:00.000Z", "first_stand")] }),
    });

    const data = await read("international");

    expect(data?.upcoming.map((one) => one.id)).toEqual(["m2", "w2"]);
    expect(data?.results.map((one) => one.id)).toEqual(["m1", "w1", "f1"]);
  });

  it("shows International with the one league that answers", async () => {
    backend({ "/api/esport/msi/schedule": schedule({ upcoming: [match("m2", "2026-06-15T10:00:00.000Z", "msi")] }) });

    expect((await read("international"))?.upcoming).toHaveLength(1);
  });

  it("keeps at most 10 matches per list", async () => {
    const many = Array.from({ length: 10 }, (_, index) => match(`w${index}`, `2026-06-${11 + index}T10:00:00.000Z`, "worlds"));
    backend({
      "/api/esport/worlds/schedule": schedule({ upcoming: many }),
      "/api/esport/msi/schedule": schedule({ upcoming: [match("m", "2026-06-11T08:00:00.000Z", "msi")] }),
    });

    const data = await read("international");

    expect(data?.upcoming).toHaveLength(10);
    expect(data?.upcoming[0]?.id).toBe("m");
  });

  it("drops what it cannot read and keeps the rest", async () => {
    backend({
      "/api/esport/lec/schedule": schedule({
        upcoming: [
          match("ok", "2026-06-12T16:00:00.000Z"),
          { ...match("one-team", "2026-06-12T16:00:00.000Z"), teams: [team("G2", "G2")] },
          { ...match("no-date", "2026-06-12T16:00:00.000Z"), startTime: "bientôt" },
          { ...match("other-league", "2026-06-12T16:00:00.000Z"), league: "lfl" },
          { ...match("no-name", "2026-06-12T16:00:00.000Z"), teams: [team("", null), team("Fnatic", "FNC")] },
          null,
          "match",
        ],
        results: "none",
      }),
    });

    const data = await read();

    expect(data?.upcoming.map((one) => one.id)).toEqual(["ok"]);
    expect(data?.results).toEqual([]);
  });

  it("reads the score and the outcome of each team of a result, and nothing of what is not one", async () => {
    backend({
      "/api/esport/lec/schedule": schedule({
        results: [
          { ...match("done", "2026-06-09T16:00:00.000Z"), bestOf: 5, teams: [team("G2 Esports", "G2", 3, "win"), team("Fnatic", "FNC", 1, "loss")] },
          // A score or an outcome the block has no words for is left out, the match staying.
          { ...match("odd", "2026-06-08T16:00:00.000Z"), bestOf: 0, teams: [team("G2 Esports", "G2", -1, "draw" as never), team("Fnatic", "FNC", 2.5, null)] },
          // A team that is not one takes its match away.
          { ...match("no-team", "2026-06-07T16:00:00.000Z"), teams: ["G2", team("Fnatic", "FNC")] },
          { ...match("three", "2026-06-06T16:00:00.000Z"), teams: [team("G2 Esports", "G2"), team("Fnatic", "FNC"), team("Karmine Corp", "KC")] },
        ],
      }),
    });

    const data = await read();

    expect(data?.results.map((one) => [one.id, one.bestOf, one.teams.map(({ gameWins, outcome }) => [gameWins, outcome])])).toEqual([
      ["done", 5, [[3, "win"], [1, "loss"]]],
      ["odd", null, [[null, null], [null, null]]],
    ]);
  });

  it("keeps a thumbnail of Leaguepedia, with the version of the file and nothing else", async () => {
    backend({
      "/api/esport/lec/schedule": schedule({
        upcoming: [
          { ...match("m", "2026-06-12T16:00:00.000Z"), teams: [{ ...team("Team Vitality", "VIT"), image: "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/Team_Vitalitylogo_square.png/revision/latest/scale-to-width-down/96?cb=20230224142251&x=1#y" }, { ...team("Fnatic", "FNC"), image: "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/Team_Vitalitylogo_square.png/revision/latest/scale-to-width-down/96?cb=abc" }] },
        ],
      }),
    });

    expect((await read())?.upcoming[0]?.teams.map((one) => one.image)).toEqual(["https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/Team_Vitalitylogo_square.png/revision/latest/scale-to-width-down/96?cb=20230224142251", "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/Team_Vitalitylogo_square.png/revision/latest/scale-to-width-down/96"]);
  });

  it.each([
    "https://evil.example/teams/g2.png",
    // lolesports is no longer a source.
    "https://static.lolesports.com/teams/g2.png",
    "https://static.wikia.nocookie.net.evil.example/lolesports_gamepedia_en/images/8/86/g2.png/revision/latest/scale-to-width-down/96",
    "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/g2.svg/revision/latest/scale-to-width-down/96",
    "https://static.wikia.nocookie.net/teams/g2.png",
    "https://static.wikia.nocookie.net/another_wiki/images/8/86/g2.png/revision/latest/scale-to-width-down/96",
    "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/g2.png/revision/latest",
    "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/../../x.png/revision/latest/scale-to-width-down/96",
    "javascript://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/g2.png/revision/latest/scale-to-width-down/96",
    "foo://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/a\\..\\..\\x.png/revision/latest/scale-to-width-down/96",
    "javascript:alert(1)",
    "g2.png",
    42,
    null,
  ])("shows no logo for %p", async (image) => {
    const first = { ...team("G2 Esports", "G2"), image };
    backend({ "/api/esport/lec/schedule": schedule({ upcoming: [{ ...match("m", "2026-06-12T16:00:00.000Z"), teams: [first, team("Fnatic", "FNC")] }] }) });

    expect((await read())?.upcoming[0]?.teams[0].image).toBeNull();
  });

  it("answers null when the schedule is not an object", async () => {
    backend({ "/api/esport/lec/schedule": ["nope"] });

    expect(await read()).toBeNull();
  });

  it("gives the date of an old copy of the schedule", async () => {
    backend({ "/api/esport/lec/schedule": schedule({ stale: true, updatedAt: "2026-06-10T15:00:00.000Z" }) });

    expect((await read())?.staleSince).toBe("2026-06-10T15:00:00.000Z");
  });

  it("no longer announces a match that started hours ago", async () => {
    backend({
      "/api/esport/lec/schedule": schedule({
        upcoming: [match("old", "2026-06-10T09:00:00.000Z"), match("late", "2026-06-10T15:00:00.000Z"), match("next", "2026-06-12T16:00:00.000Z")],
      }),
    });

    expect((await read())?.upcoming.map((one) => one.id)).toEqual(["late", "next"]);
  });

  it("does not let an unexpected failure through", async () => {
    fetchMock.mockRejectedValue(new Error("boom"));

    expect(await read()).toBeNull();
  });
});
