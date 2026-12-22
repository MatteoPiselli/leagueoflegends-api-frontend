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
  live: [],
  upcoming: [],
  results: [],
  source: "lolesports",
  stale: false,
  updatedAt: "2026-06-10T16:05:00.000Z",
  ...parts,
});
const standings = (rows: unknown[]) => ({ league: "lec", tournament: "lec_2026", stage: "Saison", rows, source: "lolesports", stale: false, updatedAt: "2026-06-10T16:05:00.000Z" });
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
  it("asks the backend for the schedule and the standings of the league, as the signed-in user", async () => {
    backend({ "/api/esport/lec/schedule": schedule(), "/api/esport/lec/standings": standings([]) });

    await read();

    expect(fetchMock.mock.calls.map(([path, options]) => [path, options?.userId])).toEqual([
      ["/api/esport/lec/schedule", USER],
      ["/api/esport/lec/standings", USER],
      ["/api/esport/live", USER],
    ]);
  });

  it("returns matches and standings without the fields the block does not show", async () => {
    backend({
      "/api/esport/lec/schedule": schedule({ upcoming: [match("next", "2026-06-12T16:00:00.000Z")] }),
      "/api/esport/lec/standings": standings([{ rank: 1, name: "G2 Esports", code: "G2", image: "https://x/y.png", wins: 5, losses: 3 }]),
    });

    expect(await read()).toEqual({
      live: [],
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
      standings: [{ league: "lec", rows: [{ rank: 1, name: "G2 Esports", code: "G2", image: null, wins: 5, losses: 3 }] }],
      leaguepedia: false,
      staleSince: null,
    });
  });

  it("answers null when the schedule does not answer, and says why in the log", async () => {
    backend({ "/api/esport/lec/standings": standings([{ rank: 1, name: "G2", code: "G2", wins: 1, losses: 0 }]) });

    expect(await read()).toBeNull();
    expect(console.warn).toHaveBeenCalledWith("[esport] /api/esport/lec/schedule: 503 ESPORT_UNAVAILABLE");
  });

  it("keeps the matches when only the standings fail", async () => {
    backend({ "/api/esport/lec/schedule": schedule({ results: [match("past", "2026-06-01T16:00:00.000Z")] }) });

    const data = await read();

    expect(data?.results).toHaveLength(1);
    expect(data?.standings).toEqual([]);
  });

  it("asks for the four international events", async () => {
    backend({});

    await read("international");

    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual([
      "/api/esport/worlds/schedule",
      "/api/esport/msi/schedule",
      "/api/esport/first_stand/schedule",
      "/api/esport/ewc/schedule",
      "/api/esport/worlds/standings",
      "/api/esport/msi/standings",
      "/api/esport/first_stand/standings",
      "/api/esport/ewc/standings",
      "/api/esport/live",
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
      "/api/esport/msi/standings": standings([{ rank: 1, name: "T1", code: "T1", wins: 3, losses: 0 }]),
    });

    const data = await read("international");

    expect(data?.upcoming.map((one) => one.id)).toEqual(["m2", "w2"]);
    expect(data?.results.map((one) => one.id)).toEqual(["m1", "w1", "f1"]);
    expect(data?.standings.map((one) => one.league)).toEqual(["msi"]);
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
      "/api/esport/lec/standings": standings([{ rank: 1, name: "G2", code: null }, { rank: "2", name: "Fnatic" }, null]),
    });

    const data = await read();

    expect(data?.upcoming.map((one) => one.id)).toEqual(["ok"]);
    expect(data?.results).toEqual([]);
    expect(data?.standings[0]?.rows).toEqual([{ rank: 1, name: "G2", code: null, image: null, wins: 0, losses: 0 }]);
  });

  it("keeps a logo of lolesports, asked in https", async () => {
    const withLogo = (image: unknown) => ({ ...match("m", "2026-06-12T16:00:00.000Z"), teams: [{ ...team("G2 Esports", "G2"), image }, team("Fnatic", "FNC")] });
    const logoOf = async (image: unknown) => {
      backend({ "/api/esport/lec/schedule": schedule({ upcoming: [withLogo(image)] }) });
      return (await read())?.upcoming[0]?.teams[0].image;
    };

    expect(await logoOf("http://static.lolesports.com/teams/1592591295312_FnaticFNC-02-SingleonDark.png")).toBe(
      "https://static.lolesports.com/teams/1592591295312_FnaticFNC-02-SingleonDark.png",
    );
    expect(await logoOf("https://static.lolesports.com/teams/g2.webp?size=40#x")).toBe("https://static.lolesports.com/teams/g2.webp");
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

  it("keeps the logos of the standings", async () => {
    backend({
      "/api/esport/lec/schedule": schedule(),
      "/api/esport/lec/standings": standings([{ rank: 1, name: "G2", code: "G2", image: "http://static.lolesports.com/teams/g2.png", wins: 1, losses: 0 }]),
    });

    expect((await read())?.standings[0]?.rows[0]?.image).toBe("https://static.lolesports.com/teams/g2.png");
  });

  it.each([
    "https://evil.example/teams/g2.png",
    "https://static.lolesports.com.evil.example/teams/g2.png",
    "https://static.lolesports.com/other/g2.png",
    "https://static.lolesports.com/teams/../secret/g2.png",
    "https://static.lolesports.com/teams/g2.svg",
    "https://static.wikia.nocookie.net/teams/g2.png",
    "https://static.wikia.nocookie.net/another_wiki/images/8/86/g2.png/revision/latest/scale-to-width-down/96",
    "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/g2.png/revision/latest",
    "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/../../x.png/revision/latest/scale-to-width-down/96",
    "https://static.lolesports.com/lolesports_gamepedia_en/images/8/86/g2.png/revision/latest/scale-to-width-down/96",
    "javascript://static.lolesports.com/teams/g2.png",
    "foo://static.lolesports.com/teams/a\\..\\..\\x.png",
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

  it("takes the live matches of the league from the live route, not from the schedule", async () => {
    const playing = (id: string, league: string) => ({ ...match(id, "2026-06-10T15:00:00.000Z", league), state: "inProgress" });
    backend({
      "/api/esport/lec/schedule": schedule({ live: [playing("from-schedule", "lec")] }),
      "/api/esport/live": { events: [playing("lec-live", "lec"), playing("lck-live", "lck")], source: "lolesports", stale: false, updatedAt: "2026-06-10T16:09:00.000Z" },
    });

    expect((await read())?.live.map((one) => one.id)).toEqual(["lec-live"]);
  });

  it("shows the live matches of the three international events", async () => {
    const playing = (id: string, league: string) => ({ ...match(id, "2026-06-10T15:00:00.000Z", league), state: "inProgress" });
    backend({
      "/api/esport/msi/schedule": schedule(),
      "/api/esport/live": { events: [playing("a", "first_stand"), playing("b", "lec"), playing("c", "worlds")] },
    });

    expect((await read("international"))?.live.map((one) => one.id)).toEqual(["a", "c"]);
  });

  it("has no live match when the live route does not answer", async () => {
    backend({ "/api/esport/lec/schedule": schedule() });

    expect((await read())?.live).toEqual([]);
  });

  it("says when the matches come from Leaguepedia", async () => {
    backend({ "/api/esport/lec/schedule": schedule({ source: "leaguepedia" }) });

    expect((await read())?.leaguepedia).toBe(true);
  });

  it("does not let an unexpected failure through", async () => {
    fetchMock.mockRejectedValue(new Error("boom"));

    expect(await read()).toBeNull();
  });
});
