import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MatchList } from "@/features/matches/components/match-list";
import { groupByDay } from "@/features/matches/days";
import { getMatch, getMatches } from "@/features/matches/queries";
import type { LpGroup, MatchRow } from "@/features/matches/types";
import { getChampionsByKey, getRunes, getSummonerSpells } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";
import { player, tenPlayers } from "../../helpers/matches";

jest.mock("@/features/matches/queries", () => ({ getMatches: jest.fn(), getMatch: jest.fn() }));

jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(async () => "16.24.1"),
  getChampionsByKey: jest.fn(),
  getSummonerSpells: jest.fn(),
  getRunes: jest.fn(),
}));

const query = jest.mocked(getMatches);
/** The read of one match, for a link the list does not hold. */
const single = jest.mocked(getMatch);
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
  ...over,
});
const PATH = "/summoner/Kazuya-EUW";
const show = async (queue: "all" | "solo" | "flex" | "normal" = "all", after?: Promise<unknown>, count = 20, open?: string | null) =>
  render(await MatchList({ puuid: PUUID, userId: USER, queue, count, path: PATH, after, open }));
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
const scrollIntoView = jest.fn();

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["setTimeout", "nextTick", "setImmediate", "queueMicrotask"] });
  query.mockReset();
  single.mockReset();
  jest.mocked(getChampionsByKey).mockReset().mockResolvedValue(new Map([[62, { id: "MonkeyKing", name: "Wukong" }]]));
  jest.mocked(getSummonerSpells).mockReset().mockResolvedValue(new Map([[4, { name: "Saut éclair", image: "SummonerFlash.png" }]]));
  jest.mocked(getRunes).mockReset().mockResolvedValue(new Map([[8112, { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" }]]));
  scrollIntoView.mockReset();
  // jsdom does not define it.
  Element.prototype.scrollIntoView = scrollIntoView;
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
      "Victoire+22 LPSolo/Duoil y a 2 h · 28:14Wukong9 / 2 / 78,0 KDA231 CSVision 22",
      // Without Data Dragon's name, the one of the match; no death, no ratio.
      "Défaite\u221218 LPFlexil y a 4 h · 28:14TwistedFate2 / 0 / 5KDA parfait231 CSVision 22",
      // No LP when the backend gives none; a queue the app has no name for.
      "VictoireAutre modeil y a 16 h · 28:14Wukong9 / 2 / 78,0 KDA231 CSVision 22",
      // Nobody wins or loses a remake, whatever the match says, and its ratio means nothing.
      "Partie annuléeSolo/Duoil y a 2 jours · 3:10Wukong9 / 2 / 7231 CSVision 22",
    ]);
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
    const detail = fr.profile.matches.detail;
    const linked = fr.profile.matches.linked;
    // The player of the profile is on the red side, which lost.
    const players = tenPlayers({ 7: { puuid: PUUID, gameName: "Moi", win: false } });
    const today = (matchId: string, hour: number, over: Partial<MatchRow> = {}) => match(matchId, `2026-12-23T${String(hour).padStart(2, "0")}:00:00.000Z`, { players, win: false, ...over });
    const older = match("EUW1_9", "2026-12-01T20:00:00.000Z", { players, win: false, queueId: 440 });
    // Third level under the heading of the list, second level above a card that stands for the list.
    /** The title of the match of a link, at this level or at any. */
    const title = (level?: number) => screen.queryByRole("heading", { level, name: linked.title });
    const before = (first: Element, second: Element) => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

    it("offers to unfold each match whose players are known, all folded at first", async () => {
      listed([today("EUW1_2", 10), today("EUW1_1", 8)]);

      await show();

      expect(expanded()).toEqual(["false", "false"]);
      // Nothing of the detail is drawn yet, and nothing is read or moved for it.
      expect(screen.queryByText("Moi")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: detail.copy.idle })).not.toBeInTheDocument();
      expect(single).not.toHaveBeenCalled();
      expect(scrollIntoView).not.toHaveBeenCalled();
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

      fireEvent.click(button);

      expect(button).toHaveAccessibleName("Détail du match : Wukong, 9 / 2 / 7");
      expect(button).toHaveAttribute("aria-expanded", "true");
    });

    it("unfolds the detail of the match clicked, with the names of Data Dragon, and leaves the others folded", async () => {
      listed([today("EUW1_2", 10), today("EUW1_1", 8)]);
      await show();

      fireEvent.click(toggleOf(rows()[1] as HTMLElement) as HTMLElement);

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
      expect(single).not.toHaveBeenCalled();
    });

    it("links to a match by the address of the profile, whatever the queue and the length shown", async () => {
      const writeText = jest.fn<Promise<void>, [string]>().mockResolvedValue();
      Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
      listed([today("EUW1_2", 10)]);
      await show("flex", undefined, 30);

      fireEvent.click(toggleOf(rows()[0] as HTMLElement) as HTMLElement);
      fireEvent.click(screen.getByRole("button", { name: detail.copy.idle }));
      await act(async () => {});

      expect(writeText).toHaveBeenCalledWith(`http://localhost${PATH}?match=EUW1_2`);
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

    describe("opened by a link", () => {
      it("unfolds from the start the match of the link that the list holds, and brings the page to it", async () => {
        listed([today("EUW1_3", 10), today("EUW1_2", 9), today("EUW1_1", 8)]);

        await show("all", undefined, 20, "EUW1_2");

        expect(expanded()).toEqual(["false", "true", "false"]);
        expect(within(rows()[1] as HTMLElement).getByText("Moi")).toBeInTheDocument();
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
        expect(rows()[1]).toContainElement(scrollIntoView.mock.contexts[0] as HTMLElement);
        // Already there: no read apart, no second copy of the match above the list.
        expect(single).not.toHaveBeenCalled();
        expect(title()).not.toBeInTheDocument();
        expect(rows()).toHaveLength(3);
      });

      it("keeps the match of the link in its row when it has no detail to unfold", async () => {
        listed([today("EUW1_2", 10, { players: null })]);

        await show("all", undefined, 20, "EUW1_2");

        expect(expanded()).toEqual([null]);
        expect(single).not.toHaveBeenCalled();
        expect(title()).not.toBeInTheDocument();
        expect(scrollIntoView).not.toHaveBeenCalled();
      });

      it("reads apart a match that the list does not hold, and shows it unfolded above the list", async () => {
        listed([today("EUW1_2", 10), today("EUW1_1", 8)]);
        single.mockResolvedValue(older);

        await show("solo", undefined, 20, "EUW1_9");

        expect(single).toHaveBeenCalledTimes(1);
        expect(single).toHaveBeenCalledWith("EUW1_9", PUUID, USER);
        // Inside the list of matches, under its own title, before the first day.
        const [first, day] = within(list()).getAllByRole("heading", { level: 3 });
        expect(first).toBe(title());
        expect(day).toHaveTextContent("Aujourd'hui");
        expect(expanded()).toEqual(["true", "false", "false"]);
        // A match of another queue than the one listed, drawn like any row.
        expect(rows()[0]).toHaveTextContent("DéfaiteFlexil y a 21 jours");
        expect(before(rows()[0] as HTMLElement, day as HTMLElement)).toBe(true);
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
        expect(rows()[0]).toContainElement(scrollIntoView.mock.contexts[0] as HTMLElement);
        // The record of the day does not count it.
        expect(day?.parentElement?.textContent).toBe("Aujourd'hui0 V · 2 D0 victoire, 2 défaites");
      });

      it("copies from the match read apart a link to that match", async () => {
        const writeText = jest.fn<Promise<void>, [string]>().mockResolvedValue();
        Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
        listed([today("EUW1_2", 10)]);
        single.mockResolvedValue(older);
        await show("all", undefined, 20, "EUW1_9");

        fireEvent.click(screen.getByRole("button", { name: detail.copy.idle }));
        await act(async () => {});

        expect(writeText).toHaveBeenCalledWith(`http://localhost${PATH}?match=EUW1_9`);
      });

      it("shows a match read apart without a button when it has no detail", async () => {
        listed([today("EUW1_2", 10)]);
        single.mockResolvedValue({ ...older, players: null });

        await show("all", undefined, 20, "EUW1_9");

        expect(title()).toBeInTheDocument();
        expect(expanded()).toEqual([null, "false"]);
        expect(rows()[0]).toHaveTextContent("Flex");
      });

      it.each(["notFound", "busy", "unavailable"] as const)("says why the match of the link is not shown (%s), above the matches that stay", async (problem) => {
        listed([today("EUW1_2", 10), today("EUW1_1", 8)]);
        single.mockResolvedValue(problem);

        await show("all", undefined, 20, "EUW1_9");

        const status = within(list()).getByRole("status");
        expect(status).toHaveTextContent(linked.problems[problem]);
        expect(before(status, rows()[0] as HTMLElement)).toBe(true);
        expect(title()).not.toBeInTheDocument();
        expect(expanded()).toEqual(["false", "false"]);
        expect(scrollIntoView).not.toHaveBeenCalled();
      });

      it("shows the match of the link above the card of a queue without a match", async () => {
        listed([]);
        single.mockResolvedValue(older);

        await show("normal", undefined, 20, "EUW1_9");

        expect(single).toHaveBeenCalledWith("EUW1_9", PUUID, USER);
        expect(title(2)).toBeInTheDocument();
        expect(expanded()).toEqual(["true"]);
        expect(within(rows()[0] as HTMLElement).getAllByRole("img", { name: "Saut éclair" })).toHaveLength(10);
        const empty = screen.getByText(fr.profile.matches.empty);
        expect(before(rows()[0] as HTMLElement, empty)).toBe(true);
      });

      it("says both that the link leads nowhere and that the queue has no match", async () => {
        listed([]);
        single.mockResolvedValue("notFound");

        await show("normal", undefined, 20, "EUW1_9");

        const status = screen.getByRole("status");
        expect(status).toHaveTextContent(linked.problems.notFound);
        expect(before(status, screen.getByText(fr.profile.matches.empty))).toBe(true);
      });

      it("still shows the match of the link when the list could not be read", async () => {
        listed("busy");
        single.mockResolvedValue(older);

        await show("all", undefined, 20, "EUW1_9");

        expect(title(2)).toBeInTheDocument();
        expect(expanded()).toEqual(["true"]);
        const card = screen.getByText(fr.profile.sectionProblems.busy.title);
        expect(before(rows()[0] as HTMLElement, card)).toBe(true);
      });

      it("says what went wrong for the link and for the list when neither could be read", async () => {
        listed("busy");
        single.mockResolvedValue("unavailable");

        await show("all", undefined, 20, "EUW1_9");

        expect(screen.getByRole("status")).toHaveTextContent(linked.problems.unavailable);
        expect(screen.getByText(fr.profile.sectionProblems.busy.title)).toBeInTheDocument();
      });

      it("finds the match of the link in the shorter list when the longer one fails", async () => {
        listed("busy");
        listed([today("EUW1_2", 10), today("EUW1_1", 8)], true);

        await show("all", undefined, 30, "EUW1_1");

        expect(expanded()).toEqual(["false", "true"]);
        expect(single).not.toHaveBeenCalled();
        // The only status left is the one of the longer list.
        expect(screen.getByRole("status")).toHaveTextContent(fr.profile.matches.moreProblems.busy);
      });

      it("reads no match apart without a link", async () => {
        listed([]);

        await show("all", undefined, 20, null);

        expect(single).not.toHaveBeenCalled();
        expect(title()).not.toBeInTheDocument();
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
      });
    });
  });
});
