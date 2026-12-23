import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { readMatchRanks } from "@/features/matches/actions";
import { MatchList } from "@/features/matches/components/match-list";
import { groupByDay } from "@/features/matches/days";
import { getMatches } from "@/features/matches/queries";
import type { LpGroup, MatchRow } from "@/features/matches/types";
import { getChampionsByKey, getRunes, getSummonerSpells } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";
import { player, tenPlayers } from "../../helpers/matches";

jest.mock("@/features/matches/queries", () => ({ getMatches: jest.fn() }));
// The rows unfold in the browser and ask a server action for the ranks: no session, no backend here.
jest.mock("@/features/matches/actions", () => ({ readMatchRanks: jest.fn() }));

jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(async () => "16.24.1"),
  getChampionsByKey: jest.fn(),
  getSummonerSpells: jest.fn(),
  getRunes: jest.fn(),
}));

const query = jest.mocked(getMatches);
const ranksQuery = jest.mocked(readMatchRanks);
const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
// 13:00 in Paris on 23 December.
const NOW = new Date("2026-12-23T12:00:00.000Z");
const match = (matchId: string, endedAt: string, over: Partial<MatchRow> = {}): MatchRow => ({
  matchId,
  queueId: 420,
  endedAt,
  durationSeconds: 1694,
  remake: false,
  win: true,
  lpChange: null,
  championId: 62,
  championName: "MonkeyKing",
  kills: 9,
  deaths: 2,
  assists: 7,
  cs: 231,
  visionScore: 22,
  items: [3089, 3020, 0, 0, 0, 0, 3363],
  players: null,
  ranks: null,
  ...over,
});
const PATH = "/summoner/Kazuya-EUW";
const show = async (queue: "all" | "solo" | "flex" | "normal" = "all", after?: Promise<unknown>, count = 20) =>
  render(await MatchList({ puuid: PUUID, userId: USER, queue, count, path: PATH, after }));
/** What the backend answers next: these matches, or why not. */
const listed = (matches: MatchRow[] | "busy", hasMore = false, lpGroups: LpGroup[] = []) =>
  query.mockResolvedValueOnce(typeof matches === "string" ? matches : { matches, lpGroups, hasMore });
const more = () => screen.queryByRole("link", { name: fr.profile.matches.more });
const list = () => screen.getByRole("region", { name: fr.profile.matches.title });
const src = (img: Element) => decodeURIComponent(img.getAttribute("src") ?? "");
/** The rows of the matches, without the players that an unfolded detail lists. */
const rows = () => screen.getAllByRole("listitem").filter((item) => !item.parentElement?.closest("li"));
/** The button that unfolds a row, or nothing for a row without a detail. */
const toggleOf = (row: HTMLElement) => within(row).queryByRole("button", { name: /^Détail du match : / });
const expanded = () => rows().map((row) => toggleOf(row)?.getAttribute("aria-expanded") ?? null);
/** Unfolds or folds a row, and lets the answer about its ranks come in. */
const press = (row: HTMLElement | undefined) => act(async () => fireEvent.click(toggleOf(row as HTMLElement) as HTMLElement));

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["setTimeout", "nextTick", "setImmediate", "queueMicrotask"] });
  query.mockReset();
  ranksQuery.mockReset().mockResolvedValue(null);
  jest.mocked(getChampionsByKey).mockReset().mockResolvedValue(new Map([[62, { id: "MonkeyKing", name: "Wukong" }]]));
  jest.mocked(getSummonerSpells).mockReset().mockResolvedValue(new Map([[4, { name: "Saut éclair", image: "SummonerFlash.png" }]]));
  jest.mocked(getRunes).mockReset().mockResolvedValue(new Map([[8112, { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" }]]));
});

afterEach(() => jest.useRealTimers());

describe("groupByDay", () => {
  it("groups the matches by the day they ended on in France, a remake counting for nobody", () => {
    const days = groupByDay([
      match("a", "2026-12-23T10:00:00.000Z"),
      match("b", "2026-12-22T23:30:00.000Z", { win: false }),
      match("c", "2026-12-22T22:30:00.000Z", { remake: true }),
      match("d", "2026-12-22T09:00:00.000Z", { win: false }),
    ], []);

    expect(days.map((day) => day.lp)).toEqual([null, null]);
    expect(days.map((day) => [day.date, day.wins, day.losses, day.matches.map(({ matchId }) => matchId)])).toEqual([
      // 00:30 in Paris is already the 23rd.
      ["2026-12-23", 1, 1, ["a", "b"]],
      ["2026-12-22", 0, 1, ["c", "d"]],
    ]);
  });

  it("totals the LP of a day only when every ranked match of the day has its own", () => {
    const at = (day: number) => `2026-12-${day}T10:00:00.000Z`;
    const days = groupByDay([
      // Solo/Duo and Flex add up; a normal game and a remake have no LP to miss.
      match("a", at(23), { lpChange: 22 }),
      match("b", at(23), { queueId: 440, win: false, lpChange: -18 }),
      match("c", at(23), { queueId: 400 }),
      match("d", at(23), { remake: true, lpChange: -5 }),
      // One ranked match without its LP: no total.
      match("e", at(22), { lpChange: 20 }),
      match("f", at(22)),
      // No ranked match at all.
      match("g", at(21), { queueId: 400 }),
      match("h", at(20), { lpChange: -20 }),
      match("i", at(20), { lpChange: 20 }),
    ], []);

    expect(days.map((day) => day.lp)).toEqual([4, null, null, 0]);
  });

  it("totals the LP that several matches of a day moved together", () => {
    const at = (day: number) => `2026-12-${day}T10:00:00.000Z`;
    const days = groupByDay(
      [
        // Two matches known together, one on its own.
        match("a", at(23), { lpChange: 22 }),
        match("b", at(23), { win: false }),
        match("c", at(23)),
        // A group that runs over two days cannot be split between them.
        match("d", at(22)),
        match("e", at(21), { win: false }),
        // A group with a match that is not listed says nothing of the listed one.
        match("f", at(20)),
        // One match of the day in no group.
        match("g", at(19)),
        match("h", at(19)),
      ],
      [
        { matchIds: ["a"], lpChange: 22 },
        { matchIds: ["c", "b"], lpChange: 3 },
        { matchIds: ["e", "d"], lpChange: 1 },
        { matchIds: ["z", "f"], lpChange: 40 },
        { matchIds: ["h"], lpChange: 20 },
      ],
    );

    expect(days.map((day) => day.lp)).toEqual([25, null, null, null, null]);
  });

  it("does not count the own LP of a match that a group it cannot use names", () => {
    const days = groupByDay([match("a", "2026-12-23T10:00:00.000Z", { lpChange: 22 })], [{ matchIds: ["a", "z"], lpChange: 40 }]);

    expect(days[0]?.lp).toBeNull();
  });
});

describe("MatchList", () => {
  it("shows in the record of a day the LP that its matches moved together, and none on their rows", async () => {
    listed([match("a", "2026-12-23T10:00:00.000Z"), match("b", "2026-12-23T08:00:00.000Z", { win: false })], false, [{ matchIds: ["b", "a"], lpChange: 3 }]);

    await show();

    expect(within(list()).getByRole("heading", { level: 3 }).parentElement?.textContent).toBe("Aujourd'hui1 V · 1 D1 victoire, 1 défaite · +3 LP");
    expect(within(list()).getAllByRole("listitem").map((row) => row.textContent?.includes("LP"))).toEqual([false, false]);
  });

  it("lists the matches by day with the record of each day", async () => {
    listed([
      match("a", "2026-12-23T10:00:00.000Z", { lpChange: 22 }),
      match("b", "2026-12-23T08:00:00.000Z", { win: false, queueId: 440, lpChange: -18, kills: 2, deaths: 0, assists: 5, championId: 4, championName: "TwistedFate" }),
      match("c", "2026-12-22T20:00:00.000Z", { queueId: 9999 }),
      match("d", "2026-12-20T20:00:00.000Z", { remake: true, win: false, lpChange: 0, durationSeconds: 190 }),
    ]);

    await show();

    expect(query).toHaveBeenCalledWith(PUUID, "all", 20, USER);
    expect(within(list()).getAllByRole("heading", { level: 3 }).map((heading) => heading.parentElement?.textContent)).toEqual([
      "Aujourd'hui1 V · 1 D1 victoire, 1 défaite · +4 LP",
      "Hier1 V · 0 D1 victoire, 0 défaite",
      // A day of remakes only has no record.
      "20 décembre",
    ]);
    expect(within(list()).getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      "Victoire+22 LPSolo/Duoil y a 2 h · 28:14Wukong9 / 2 / 78,0 KDA231 CS · 8,2/minVision 22",
      // Without Data Dragon's name, the one of the match; no death, no ratio.
      "Défaite\u221218 LPFlexil y a 4 h · 28:14TwistedFate2 / 0 / 5KDA parfait231 CS · 8,2/minVision 22",
      // No LP when the backend gives none; a queue the app has no name for.
      "VictoireAutre modeil y a 16 h · 28:14Wukong9 / 2 / 78,0 KDA231 CS · 8,2/minVision 22",
      // Nobody wins or loses a remake, whatever the match says, and its ratio means nothing.
      "Partie annuléeSolo/Duoil y a 2 jours · 3:10Wukong9 / 2 / 7231 CS · 72,9/minVision 22",
    ]);
  });

  describe("figures of a row", () => {
    const at = "2026-12-23T10:00:00.000Z";
    /** The player of the profile in a match of ten: 8 kills and 5 assists out of the 21 kills of the red side. */
    const played = (overs: Parameters<typeof tenPlayers>[0] = {}) =>
      tenPlayers({ 5: { kills: 13 }, 6: { kills: 0 }, 7: { puuid: PUUID, win: false, kills: 8, assists: 5 }, 8: { kills: 0 }, 9: { kills: 0 }, ...overs });
    /** What a row writes under its score, the last thing it writes in bold; nothing when the score stands alone. */
    const underScore = (row: HTMLElement) => [...row.querySelectorAll("strong")].at(-1)?.nextElementSibling ?? null;
    /** The line under the score of each row, and its line of minions. */
    const figures = () => rows().map((row) => [underScore(row)?.textContent ?? null, within(row).getByText(/ CS/).textContent]);

    it("writes the minions per minute next to the minions", async () => {
      listed([
        match("a", at, { cs: 189, durationSeconds: 1575 }),
        match("b", at, { cs: 231, durationSeconds: 1694 }),
        // A support; a match over the hour.
        match("c", at, { cs: 24, durationSeconds: 1694 }),
        match("d", at, { cs: 412, durationSeconds: 3727 }),
        match("e", at, { cs: 0 }),
      ]);

      await show();

      expect(figures().map(([, cs]) => cs)).toEqual(["189 CS · 7,2/min", "231 CS · 8,2/min", "24 CS · 0,9/min", "412 CS · 6,6/min", "0 CS · 0,0/min"]);
    });

    it("writes a rate of zero, not a broken one, for a match that lasted no time", async () => {
      listed([match("a", at, { cs: 189, durationSeconds: 0 })]);

      await show();

      expect(figures()).toEqual([["8,0 KDA", "189 CS · 0,0/min"]]);
      expect(list().textContent).not.toMatch(/NaN|∞|Infinity/);
    });

    it("writes next to the ratio the share of the kills of their team the player took part in", async () => {
      listed([match("a", at, { win: false, kills: 8, deaths: 2, assists: 5, players: played() })]);

      await show();

      expect(figures()).toEqual([["6,5 KDA · 62\u00a0% KP", "231 CS · 8,2/min"]]);
    });

    it("writes the share of kills after a perfect ratio too, and from nothing to everything", async () => {
      listed([
        match("a", at, { win: false, kills: 8, deaths: 0, assists: 5, players: played() }),
        match("b", at, { win: false, kills: 0, deaths: 3, assists: 0, players: played({ 7: { puuid: PUUID, win: false, kills: 0, assists: 0 } }) }),
        match("c", at, { win: false, kills: 21, deaths: 3, assists: 0, players: played({ 5: { kills: 0 }, 7: { puuid: PUUID, win: false, kills: 21, assists: 0 } }) }),
      ]);

      await show();

      expect(figures().map(([ratio]) => ratio)).toEqual(["KDA parfait · 62\u00a0% KP", "0,0 KDA · 0\u00a0% KP", "7,0 KDA · 100\u00a0% KP"]);
    });

    it("counts the kills of the side of the player only", async () => {
      // The blue side, with its 45 kills, changes nothing to the 21 of the red one.
      listed([match("a", at, { win: false, players: played({ 0: { kills: 40 } }) })]);

      await show();

      expect(figures().map(([ratio]) => ratio)).toEqual(["8,0 KDA · 62\u00a0% KP"]);
    });

    it("writes the ratio alone when the team of the player has no kill", async () => {
      const players = played({ 5: { kills: 0 }, 7: { puuid: PUUID, win: false, kills: 0, assists: 0 } });
      listed([match("a", at, { win: false, kills: 0, deaths: 6, assists: 0, players }), match("b", at, { win: false, kills: 0, deaths: 0, assists: 0, players })]);

      await show();

      expect(figures().map(([ratio]) => ratio)).toEqual(["0,0 KDA", "KDA parfait"]);
      expect(list().textContent).not.toContain("KP");
    });

    it("writes the ratio alone when the players of the match could not be read, or the player is not among them", async () => {
      listed([match("a", at, { players: null }), match("b", at, { players: tenPlayers() })]);

      await show();

      expect(figures().map(([ratio]) => ratio)).toEqual(["8,0 KDA", "8,0 KDA"]);
      expect(list().textContent).not.toContain("KP");
    });

    it("writes neither ratio nor share of kills for a remake, whoever played it", async () => {
      listed([match("a", at, { remake: true, durationSeconds: 190, players: played() })]);

      await show();

      const [row] = rows();
      expect(underScore(row as HTMLElement)).toBeNull();
      expect(row?.textContent).not.toMatch(/KDA|KP/);
      // The minions stay, with their rate.
      expect(row).toHaveTextContent("231 CS · 72,9/min");
    });

    it("writes the share of kills of a match that has no detail to unfold", async () => {
      // Arena: sixteen players in eight pairs, the player of the profile in one of them.
      const players = Array.from({ length: 16 }, (_, index) => player({ puuid: index === 0 ? PUUID : `p${index}`, teamId: (index % 8) + 1, kills: 4, assists: 2 }));
      listed([match("a", at, { players })]);

      await show();

      expect(figures().map(([ratio]) => ratio)).toEqual(["8,0 KDA · 75\u00a0% KP"]);
      expect(expanded()).toEqual([null]);
    });
  });

  it("writes the result in words, with the color of the result behind", async () => {
    listed([match("a", "2026-12-23T10:00:00.000Z"), match("b", "2026-12-23T09:00:00.000Z", { win: false }), match("c", "2026-12-23T08:00:00.000Z", { remake: true })]);

    await show();

    const [won, lost, remade] = within(list()).getAllByRole("listitem");
    expect(won).toHaveClass("bg-win-surface");
    expect(within(won as HTMLElement).getByText("Victoire")).toHaveClass("text-win");
    expect(lost).toHaveClass("bg-loss-surface");
    expect(within(lost as HTMLElement).getByText("Défaite")).toHaveClass("text-loss");
    expect(remade).toHaveClass("bg-surface");
  });

  it("draws the champion and the items of Data Dragon, an empty slot staying empty", async () => {
    listed([match("a", "2026-12-23T10:00:00.000Z")]);

    await show();

    const images = [...list().querySelectorAll("img")].map(src);
    expect(images).toHaveLength(4);
    expect(images[0]).toContain("/cdn/16.24.1/img/champion/MonkeyKing.png");
    // The same 40 px portrait as in the Champions card.
    expect(list().querySelector("img")).toHaveAttribute("width", "40");
    expect(images.slice(1).map((image) => /item\/(\d+)\.png/.exec(image)?.[1])).toEqual(["3089", "3020", "3363"]);
  });

  it("explains the missing LP where ranked matches can be listed", async () => {
    listed([match("a", "2026-12-23T10:00:00.000Z")]);

    const { unmount } = await show("solo");
    expect(screen.getByText(fr.profile.matches.lpNote)).toBeInTheDocument();
    unmount();

    listed([match("a", "2026-12-23T10:00:00.000Z", { queueId: 400 })]);
    await show("normal");
    expect(screen.queryByText(fr.profile.matches.lpNote)).not.toBeInTheDocument();
  });

  it("waits for the read it is given before asking for its own", async () => {
    let release = () => {};
    const after = new Promise<void>((resolve) => (release = resolve));
    listed([]);

    const shown = show("solo", after);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(query).not.toHaveBeenCalled();
    release();
    await shown;

    expect(query).toHaveBeenCalledTimes(1);
  });

  it("says when the queue has no recent match", async () => {
    listed([]);

    await show("flex");

    expect(screen.getByText(fr.profile.matches.empty)).toBeInTheDocument();
  });

  it("says when the matches could not be read", async () => {
    listed("busy");

    await show();

    expect(screen.getByText(fr.profile.sectionProblems.busy.title)).toBeInTheDocument();
  });

  describe("longer lists", () => {
    const some = [match("a", "2026-12-23T10:00:00.000Z")];

    it("offers ten more matches when older ones exist, in the same queue", async () => {
      listed(some, true);

      await show("flex", undefined, 30);

      expect(query).toHaveBeenCalledWith(PUUID, "flex", 30, USER);
      expect(more()).toHaveAttribute("href", `${PATH}?file=flex&matchs=40`);
    });

    it("offers nothing more at the end of the matches", async () => {
      listed(some, false);

      await show("all", undefined, 100);

      expect(more()).not.toBeInTheDocument();
    });

    it("offers the same hundred again when the backend cut the list short", async () => {
      listed(some, true);

      await show("all", undefined, 100);

      expect(more()).toHaveAttribute("href", `${PATH}?matchs=100`);
    });

    it("says why when the longer list fails and the shorter one is empty", async () => {
      listed("busy");
      listed([]);

      await show("all", undefined, 30);

      expect(screen.getByText(fr.profile.sectionProblems.busy.title)).toBeInTheDocument();
      expect(screen.queryByText(fr.profile.matches.empty)).not.toBeInTheDocument();
    });

    it("keeps the matches already shown when the longer list cannot be read, and offers to try again", async () => {
      listed("busy");
      listed(some, true);

      await show("all", undefined, 40);

      expect(query.mock.calls.map(([, , count]) => count)).toEqual([40, 30]);
      expect(within(list()).getAllByRole("listitem")).toHaveLength(1);
      expect(screen.getByRole("status")).toHaveTextContent(fr.profile.matches.moreProblems.busy);
      // The same length again, not ten more.
      expect(more()).toHaveAttribute("href", `${PATH}?matchs=40`);
    });

    it("says the matches could not be read when the shorter list fails too", async () => {
      listed("busy");
      listed("busy");

      await show("all", undefined, 30);

      expect(screen.getByText(fr.profile.sectionProblems.busy.title)).toBeInTheDocument();
      expect(more()).not.toBeInTheDocument();
    });
  });

  describe("detail of a match", () => {
    // The player of the profile is on the red side, which lost.
    const players = tenPlayers({ 7: { puuid: PUUID, gameName: "Moi", win: false } });
    const today = (matchId: string, hour: number, over: Partial<MatchRow> = {}) => match(matchId, `2026-12-23T${String(hour).padStart(2, "0")}:00:00.000Z`, { players, win: false, ...over });

    it("offers to unfold each match whose players are known, all folded at first", async () => {
      listed([today("EUW1_2", 10), today("EUW1_1", 8)]);

      await show();

      expect(expanded()).toEqual(["false", "false"]);
      // Nothing of the detail is drawn yet.
      expect(screen.queryByText("Moi")).not.toBeInTheDocument();
      expect(screen.getAllByRole("button")).toHaveLength(2);
    });

    it("names each button after its match, so that two of them never read the same", async () => {
      listed([today("EUW1_3", 10), today("EUW1_2", 9, { championId: 4, championName: "TwistedFate", kills: 2, deaths: 0, assists: 5 }), today("EUW1_1", 8, { kills: 0, deaths: 11, assists: 1 })]);

      await show();

      expect(rows().map((row) => toggleOf(row)?.getAttribute("aria-label"))).toEqual([
        fr.profile.matches.detail.toggle("Wukong", "9 / 2 / 7"),
        // Without Data Dragon's name, the one of the match.
        "Détail du match : TwistedFate, 2 / 0 / 5",
        "Détail du match : Wukong, 0 / 11 / 1",
      ]);
    });

    it("keeps the name of a button when its match is unfolded", async () => {
      listed([today("EUW1_3", 10)]);
      await show();
      const button = toggleOf(rows()[0] as HTMLElement) as HTMLElement;

      await act(async () => fireEvent.click(button));

      expect(button).toHaveAccessibleName("Détail du match : Wukong, 9 / 2 / 7");
      expect(button).toHaveAttribute("aria-expanded", "true");
    });

    it("unfolds the detail of the match clicked, with the names of Data Dragon, and leaves the others folded", async () => {
      listed([today("EUW1_2", 10), today("EUW1_1", 8)]);
      await show();

      await press(rows()[1]);

      expect(expanded()).toEqual(["false", "true"]);
      const [, row] = rows();
      expect(within(row as HTMLElement).getAllByRole("list").map((team) => team.getAttribute("aria-label"))).toEqual(["Victoire · côté bleu", "Défaite · côté rouge"]);
      expect(within(row as HTMLElement).getAllByRole("list").map((team) => within(team).getAllByRole("listitem").length)).toEqual([5, 5]);
      expect(within(row as HTMLElement).getByText("Moi").closest("li")).toHaveClass("bg-self");
      expect(within(row as HTMLElement).getAllByRole("img", { name: "Saut éclair" })).toHaveLength(10);
      expect(within(row as HTMLElement).getAllByRole("img", { name: "Électrocution" })).toHaveLength(10);
      expect(getSummonerSpells).toHaveBeenCalledWith("16.24.1");
      expect(getRunes).toHaveBeenCalledWith("16.24.1");
      // Its data came with the list.
      expect(query).toHaveBeenCalledTimes(1);
    });

    it("writes for each player of the detail their share of kills and their minions per minute", async () => {
      const figures = tenPlayers({ 5: { kills: 13 }, 6: { kills: 0 }, 7: { puuid: PUUID, gameName: "Moi", win: false, kills: 8, assists: 5, cs: 189 }, 8: { kills: 0 }, 9: { kills: 0 } });
      listed([today("EUW1_1", 8, { durationSeconds: 1575, players: figures })]);
      await show();

      await press(rows()[0]);

      const mine = within(rows()[0] as HTMLElement).getByText("Moi").closest("li");
      expect(mine).toHaveTextContent("8 / 2 / 562 % KP189 CS7,2/min");
      // The blue side is measured against its own 45 kills.
      expect(within(rows()[0] as HTMLElement).getByText("Joueur0").closest("li")).toHaveTextContent("9 / 2 / 736 % KP231 CS8,8/min");
    });

    it("asks for the ranks of the match unfolded, and of no other, with the number of its players", async () => {
      // The ranks follow the order of the match, not the one of the teams on screen.
      ranksQuery.mockResolvedValueOnce(tenPlayers().map((_one, index) => (index === 7 ? { tier: "GOLD", division: "I" } : index === 0 ? { tier: "MASTER", division: null } : null)));
      listed([today("EUW1_2", 10), today("EUW1_1", 8)]);
      await show();
      expect(ranksQuery).not.toHaveBeenCalled();

      await press(rows()[1]);

      expect(ranksQuery).toHaveBeenCalledTimes(1);
      expect(ranksQuery).toHaveBeenCalledWith("EUW1_1", 10);
      const [, row] = rows();
      expect(within(row as HTMLElement).getByText("Moi").closest("li")).toHaveTextContent("Moi #EUWOr I");
      expect(within(row as HTMLElement).getByText("Joueur0").closest("li")).toHaveTextContent("Joueur0 #EUWMaître");
      expect(within(row as HTMLElement).getAllByText(fr.profile.ranked.unranked)).toHaveLength(8);
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it("shows at once the ranks that came with a match, without asking for them", async () => {
      const ranks = tenPlayers().map((_one, index) => (index === 7 ? ({ tier: "DIAMOND", division: "II" } as const) : null));
      listed([today("EUW1_2", 10, { ranks }), today("EUW1_1", 8)]);
      await show();

      await press(rows()[0]);

      expect(ranksQuery).not.toHaveBeenCalled();
      expect(within(rows()[0] as HTMLElement).getByText("Moi").closest("li")).toHaveTextContent("Moi #EUWDiamant II");
      expect(within(rows()[0] as HTMLElement).getAllByText("Non classé")).toHaveLength(9);
    });

    it("keeps the detail, without ranks, of a match whose ranks cannot be read", async () => {
      listed([today("EUW1_1", 8)]);
      await show();

      await press(rows()[0]);

      expect(ranksQuery).toHaveBeenCalledWith("EUW1_1", 10);
      expect(within(rows()[0] as HTMLElement).getAllByRole("list").map((team) => within(team).getAllByRole("listitem").length)).toEqual([5, 5]);
      expect(screen.queryByText("Non classé")).not.toBeInTheDocument();
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it.each<[string, Partial<MatchRow>]>([
      ["whose players could not be read", { players: null }],
      // Arena: pairs, not two teams.
      ["played in more than two teams", { players: Array.from({ length: 16 }, (_, index) => player({ puuid: index === 0 ? PUUID : `p${index}`, teamId: (index % 8) + 1 })) }],
      ["with more than five players a side", { players: Array.from({ length: 16 }, (_, index) => player({ puuid: index === 0 ? PUUID : `p${index}`, teamId: index < 8 ? 100 : 200, win: index < 8 })) }],
      // The first Arena, in pairs spread over the two sides: winners and losers on each.
      ["where a side holds winners and losers", { players: tenPlayers({ 7: { puuid: PUUID }, 2: { win: false }, 8: { win: true } }) }],
      ["where both sides have the same result", { players: tenPlayers({ 7: { puuid: PUUID } }).map((one) => ({ ...one, win: false })) }],
    ])("keeps the row of a match %s, with nothing to unfold", async (_what, over) => {
      listed([today("EUW1_2", 10, over), today("EUW1_1", 8)]);

      await show();

      expect(expanded()).toEqual([null, "false"]);
      expect(rows()[0]).toHaveTextContent("9 / 2 / 7");
      expect(within(rows()[0] as HTMLElement).queryByRole("button")).not.toBeInTheDocument();
    });
  });
});
