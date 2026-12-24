import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import { readMatchRanks } from "@/features/matches/actions";
import { MatchList, MatchListSkeleton } from "@/features/matches/components/match-list";
import { groupByDay } from "@/features/matches/days";
import { getMatches } from "@/features/matches/queries";
import type { LpGroup, MatchRow } from "@/features/matches/types";
import { TipsProvider } from "@/features/matches/components/tips";
import { getChampionsByKey, getItems, getRunes, getSummonerSpells, spellUrl, type GameItem } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";
import { lanedPlayers, player, tenPlayers } from "../../helpers/matches";

jest.mock("@/features/matches/queries", () => ({ getMatches: jest.fn() }));
// The rows unfold in the browser and ask a server action for the ranks: no session, no backend here.
jest.mock("@/features/matches/actions", () => ({ readMatchRanks: jest.fn() }));

jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(async () => "16.24.1"),
  getChampionsByKey: jest.fn(),
  getSummonerSpells: jest.fn(),
  getRunes: jest.fn(),
  getItems: jest.fn(),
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
/** What Data Dragon says of an item, with a price and a line of text. */
const gameItem = (name: string, gold = 3000): GameItem => ({ name, gold, text: [[{ text: "+120", tone: "strong" }, { text: " puissance", tone: "plain" }]] });
const PATH = "/summoner/Kazuya-EUW";
const show = async (queue: "all" | "solo" | "flex" | "normal" = "all", after?: Promise<unknown>, count = 20, tab: "matchs" | "champions" | "maitrises" = "matchs") =>
  render(await MatchList({ puuid: PUUID, userId: USER, queue, tab, count, path: PATH, after }));
/** What the backend answers next: these matches, or why not. */
const listed = (matches: MatchRow[] | "busy", hasMore = false, lpGroups: LpGroup[] = []) =>
  query.mockResolvedValueOnce(typeof matches === "string" ? matches : { matches, lpGroups, hasMore });
const more = () => screen.queryByRole("link", { name: fr.profile.matches.more });
const list = () => screen.getByRole("region", { name: fr.profile.matches.title });
const src = (img: Element) => decodeURIComponent(img.getAttribute("src") ?? "");
/** The rows of the matches, without the players that an unfolded detail lists. */
const rows = () => screen.getAllByRole("listitem").filter((item) => !item.parentElement?.closest("li"));
/** Testing Library reads a non-breaking space as a plain one, in the page but not in the text it is given. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
/** The button that unfolds a row, or nothing for a row without a detail. */
const toggleOf = (row: HTMLElement) => within(row).queryByRole("button", { name: /^Détail du match\u00a0: / });
const expanded = () => rows().map((row) => toggleOf(row)?.getAttribute("aria-expanded") ?? null);
/** Unfolds or folds a row, and lets the answer about its ranks come in. */
const press = (row: HTMLElement | undefined) => act(async () => fireEvent.click(toggleOf(row as HTMLElement) as HTMLElement));

// jsdom has no PointerEvent: the kind of pointer is written on the event, where React reads it.
const byTouch = (event: Event) => Object.defineProperty(event, "pointerType", { value: "touch" });
/** A finger comes on an element, then lifts: the pointer enters and leaves at once. */
const touchOn = (target: Element) => {
  fireEvent(target, byTouch(createEvent.pointerOver(target)));
  fireEvent(target, byTouch(createEvent.pointerOut(target)));
};
const touchDown = (target: Element) => fireEvent(target, byTouch(createEvent.pointerDown(target)));

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ["setTimeout", "nextTick", "setImmediate", "queueMicrotask"] });
  query.mockReset();
  ranksQuery.mockReset().mockResolvedValue(null);
  jest.mocked(getChampionsByKey).mockReset().mockResolvedValue(new Map([[62, { id: "MonkeyKing", name: "Wukong" }]]));
  jest.mocked(getSummonerSpells).mockReset().mockResolvedValue(new Map([[4, { name: "Saut éclair", image: "SummonerFlash.png" }]]));
  jest.mocked(getRunes).mockReset().mockResolvedValue(new Map([[8112, { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" }]]));
  // Data Dragon knows more items than the matches show, and not the trinket 3363.
  jest.mocked(getItems).mockReset().mockResolvedValue(new Map([[3089, gameItem("Coiffe de Rabadon", 3600)], [3020, gameItem("Chaussures de sorcier", 1100)], [6655, gameItem("Tempête de Luden", 2850)], [1001, gameItem("Bottes", 300)]]));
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

describe("MatchListSkeleton", () => {
  it("tells screen readers that the matches are loading, and draws a heading and five rows for the eye", () => {
    const { container } = render(<MatchListSkeleton />);

    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Chargement\u00a0: Matchs");
    expect(status.firstElementChild).toHaveClass("sr-only");
    const blocks = [...status.querySelectorAll('[aria-hidden="true"]')];
    expect(blocks.map((block) => block.classList.contains("h-20"))).toEqual([false, true, true, true, true, true]);
    expect(blocks[0]).toHaveClass("h-6", "w-32");
    // Nothing to read or to press before the list is there.
    expect(container.querySelector("a, button, img")).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });
});

describe("MatchList", () => {
  it("shows in the record of a day the LP that its matches moved together, and none on their rows", async () => {
    listed([match("a", "2026-12-23T10:00:00.000Z"), match("b", "2026-12-23T08:00:00.000Z", { win: false })], false, [{ matchIds: ["b", "a"], lpChange: 3 }]);

    await show();

    expect(within(list()).getByRole("heading", { level: 3 }).parentElement?.textContent).toBe("Aujourd'hui1 Victoire1 Défaite+3 LP");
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
      "Aujourd'hui1 Victoire1 Défaite+4 LP",
      "Hier1 Victoire0 Défaite",
      // A day of remakes only has no record.
      "20 décembre",
    ]);
    expect(within(list()).getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      "Victoire+22 LPSolo/Duoil y a 2 h · 28:14Wukong9 / 2 / 78,0 KDA231 CS8,2/min",
      // Without Data Dragon's name, the one of the match; no death, no ratio.
      "Défaite\u221218 LPFlexil y a 4 h · 28:14TwistedFate2 / 0 / 5KDA parfait231 CS8,2/min",
      // No LP when the backend gives none; a queue the app has no name for.
      "VictoireAutre modeil y a 16 h · 28:14Wukong9 / 2 / 78,0 KDA231 CS8,2/min",
      // Nobody wins or loses a remake, whatever the match says, and its ratio means nothing.
      "Partie annuléeSolo/Duoil y a 2 jours · 3:10Wukong9 / 2 / 7231 CS72,9/min",
    ]);
    // The vision score comes with a match and is no longer written.
    expect(list().textContent).not.toMatch(/vision/i);
  });

  describe("record of a day", () => {
    const at = (day: number, hour = 10) => `2026-12-${day}T${String(hour).padStart(2, "0")}:00:00.000Z`;
    /** What each day writes next to its name, plate by plate: its text, its classes, and whether a screen reader skips it. */
    const records = () =>
      within(list())
        .getAllByRole("heading", { level: 3 })
        .map((heading) => [...(heading.nextElementSibling?.children ?? [])].map((part) => ({ text: part.textContent, classes: part.className, hidden: part.getAttribute("aria-hidden") === "true" })));
    const WON = "bg-win/15 text-win";
    const LOST = "bg-loss/15 text-loss";

    it("writes the wins on blue and the losses on red, in words that a screen reader reads too", async () => {
      listed([match("a", at(23, 10), { queueId: 400 }), match("b", at(23, 9), { queueId: 400 }), match("c", at(23, 8), { queueId: 400 }), match("d", at(22), { queueId: 400, win: false }), match("e", at(22, 9), { queueId: 400, win: false })]);

      await show();

      const [today, yesterday] = records();
      expect(today?.map(({ text, hidden }) => [text, hidden])).toEqual([
        // Plural above one only.
        ["3 Victoires", false],
        // A day without a loss still writes its zero, on red, in the singular.
        ["0 Défaite", false],
      ]);
      expect(yesterday?.map(({ text, hidden }) => [text, hidden])).toEqual([
        ["0 Victoire", false],
        ["2 Défaites", false],
      ]);
      // The words on the plates are all there is: no second wording for a screen reader next to them.
      expect(list().querySelector("h3 + span .sr-only")).toBeNull();
      for (const day of [today, yesterday]) {
        expect(day?.[0]?.classes).toContain(WON);
        expect(day?.[0]?.classes).not.toContain("loss");
        expect(day?.[1]?.classes).toContain(LOST);
        expect(day?.[1]?.classes).not.toContain("win");
      }
    });

    it("writes the LP of a day on blue when it won some, on red when it lost some, on grey when it moved none", async () => {
      listed([
        match("a", at(23), { lpChange: 22 }),
        match("b", at(23, 9), { win: false, lpChange: -18 }),
        // More wins than losses, and LP lost all the same: the color follows the LP, not the record.
        match("c", at(22), { lpChange: 1 }),
        match("d", at(22, 9), { lpChange: 1 }),
        match("e", at(22, 8), { win: false, lpChange: -28 }),
        match("f", at(21), { lpChange: 20 }),
        match("g", at(21, 9), { win: false, lpChange: -20 }),
      ]);

      await show();

      const lp = records().map((day) => day.at(-1));
      expect(lp.map((plate) => plate?.text)).toEqual(["+4 LP", "\u221226 LP", "0 LP"]);
      // Read aloud, like the words of the record.
      expect(lp.map((plate) => plate?.hidden)).toEqual([false, false, false]);
      expect(lp[0]?.classes).toContain(WON);
      expect(lp[1]?.classes).toContain(LOST);
      expect(lp[1]?.classes).not.toContain("win");
      expect(lp[2]?.classes).toContain("bg-raised");
      expect(lp[2]?.classes).not.toMatch(/win|loss/);
      expect(records().map((day) => day.length)).toEqual([3, 3, 3]);
    });

    it("writes the LP that a group of matches lost together on red", async () => {
      listed([match("a", at(23)), match("b", at(23, 9), { win: false })], false, [{ matchIds: ["b", "a"], lpChange: -3 }]);

      await show();

      const [day] = records();
      expect(day?.at(-1)).toMatchObject({ text: "\u22123 LP", hidden: false });
      expect(day?.at(-1)?.classes).toContain(LOST);
    });

    it("writes the record without LP for a day whose LP is not known", async () => {
      listed([
        // One ranked match without its LP; then normal games only.
        match("a", at(23), { lpChange: 22 }),
        match("b", at(23, 9), { win: false }),
        match("c", at(22), { queueId: 400 }),
      ]);

      await show();

      expect(records().map((day) => day.map(({ text }) => text))).toEqual([
        ["1 Victoire", "1 Défaite"],
        ["1 Victoire", "0 Défaite"],
      ]);
      expect(within(list()).getAllByRole("heading", { level: 3 }).map((heading) => heading.parentElement?.textContent?.includes("LP"))).toEqual([false, false]);
    });

    it("writes nothing next to a day of remakes only, whatever LP they carry", async () => {
      listed([match("a", at(23), { remake: true, lpChange: -5 }), match("b", at(23, 9), { remake: true, win: false }), match("c", at(22), { win: false, lpChange: -18 })]);

      await show();

      const [today, yesterday] = within(list()).getAllByRole("heading", { level: 3 });
      expect(today?.parentElement?.textContent).toBe("Aujourd'hui");
      expect(today?.nextElementSibling).toBeNull();
      // A remake of another day takes nothing from the record of this one.
      expect(yesterday?.parentElement?.textContent).toBe("Hier0 Victoire1 Défaite\u221218 LP");
    });
  });

  describe("LP of a row", () => {
    const at = "2026-12-23T10:00:00.000Z";
    /** The plate of each row that writes its LP, or nothing for a row without LP. */
    const plates = () => rows().map((row) => within(row).queryByText(/ LP$/));

    it("writes the LP of a match on a dark plate, in the color of its result", async () => {
      listed([match("a", at, { lpChange: 22 }), match("b", at, { win: false, lpChange: -26 })]);

      await show();

      const [won, lost] = plates();
      expect(won).toHaveTextContent("+22 LP");
      expect(won).toHaveClass("bg-canvas", "text-win");
      expect(won).not.toHaveClass("text-loss");
      expect(lost).toHaveTextContent("\u221226 LP");
      expect(lost).toHaveClass("bg-canvas", "text-loss");
      expect(lost).not.toHaveClass("text-win");
      // Dark whatever the result: the plate never takes the tint of its row.
      for (const plate of [won, lost]) expect(plate?.className).not.toMatch(/bg-(win|loss)-surface|bg-raised/);
    });

    it("colors the LP after the result of the match, not after their sign", async () => {
      listed([
        // A win at the top of a division, a loss the backend found no LP lost for, and a win that cost LP.
        match("a", at, { lpChange: 0 }),
        match("b", at, { win: false, lpChange: 0 }),
        match("c", at, { lpChange: -3 }),
        match("d", at, { win: false, lpChange: 4 }),
      ]);

      await show();

      expect(plates().map((plate) => plate?.textContent)).toEqual(["0 LP", "0 LP", "\u22123 LP", "+4 LP"]);
      expect(plates().map((plate) => [plate?.classList.contains("bg-canvas"), plate?.classList.contains("text-win"), plate?.classList.contains("text-loss")])).toEqual([
        [true, true, false],
        [true, false, true],
        [true, true, false],
        [true, false, true],
      ]);
    });

    it("draws no plate for a match without LP, nor for a remake that carries some", async () => {
      listed([match("a", at), match("b", at, { queueId: 400 }), match("c", at, { remake: true, lpChange: -5 }), match("d", at, { remake: true, win: false, lpChange: 0 })]);

      await show();

      expect(plates()).toEqual([null, null, null, null]);
      expect(list().querySelector(".bg-canvas")).toBeNull();
    });
  });

  describe("player in front", () => {
    const at = "2026-12-23T10:00:00.000Z";
    /** The player of the profile in the middle of the red side, facing `p2`, who plays this champion. */
    const facing = (champion: { championId: number; championName: string }, overs: Parameters<typeof lanedPlayers>[0] = {}) =>
      lanedPlayers({ 2: champion, 7: { puuid: PUUID, win: false }, ...overs });
    const zed = { championId: 238, championName: "Zed" };
    /** What a row says of the player in front to a screen reader, or nothing. */
    const spoken = (row: HTMLElement) => within(row).queryByText(/^contre /);
    const portraits = (row: HTMLElement) => [...row.querySelectorAll("img")].map(src).filter((image) => image.includes("/img/champion/"));

    it("on a phone, draws a row on three lines: the match and the two champions, the score, then the spells, runes and items", async () => {
      listed([match("a", at, { win: false, players: facing(zed) })]);

      await show();

      const [row] = rows() as [HTMLElement];
      const lines = [...(within(row).getByText("Défaite").parentElement?.parentElement?.parentElement?.children ?? [])];
      expect(lines).toHaveLength(3);
      // The first two are boxes on a phone only: from 640 px their content joins the single line of the row.
      for (const line of lines.slice(0, 2)) expect(line).toHaveClass("max-sm:flex", "max-sm:w-full", "sm:contents");
      expect(lines[2]).toHaveClass("max-sm:w-full");
      expect(lines[0]).toContainElement(within(row).getByText("Défaite"));
      expect(lines[0]).toContainElement(spoken(row));
      expect(portraits(lines[0] as HTMLElement)).toHaveLength(2);
      expect([...(lines[1]?.children ?? [])].map((part) => part.firstElementChild?.textContent)).toEqual(["9 / 2 / 7", fr.profile.matches.cs(231)]);
      expect(lines[2]?.querySelectorAll('img[src*="item"]')).toHaveLength(3);
      // The date stays on one line there.
      expect(within(row).getByText(/ · \d+:\d\d$/)).toHaveClass("max-sm:min-[360px]:whitespace-nowrap");
    });

    it("draws the portrait of the player at the same post on the other team, after the items on a wide screen", async () => {
      listed([match("a", at, { win: false, players: facing(zed) })]);

      await show();

      const [row] = rows() as [HTMLElement];
      const name = spoken(row);
      expect(name).toHaveTextContent(/^contre Zed$/);
      expect(name).toHaveClass("sr-only");
      const [versus, portrait] = [...(name?.parentElement?.children ?? [])];
      // "vs" is for the eye; a screen reader has "contre Zed".
      expect(versus).toHaveTextContent(/^vs$/);
      expect(versus).toHaveAttribute("aria-hidden", "true");
      expect(portrait).toHaveAttribute("aria-hidden", "true");
      expect(src(portrait?.querySelector("img") as Element)).toContain("/cdn/16.24.1/img/champion/Zed.png");
      // As large as the portrait of the player of the profile, the first of the row.
      expect(portrait?.querySelector("img")).toHaveAttribute("width", "40");
      expect(portrait).toHaveClass("size-10", "rounded-lg");
      expect(row.querySelector("img")).toHaveAttribute("width", "40");
      expect(row.querySelectorAll(".size-10")).toHaveLength(2);
      // Written right after the champion of the player, with whom it shares the first line of a phone. From
      // 640 px that line is not a box any more, and the portrait goes after the items, before the button.
      expect([...row.querySelectorAll("img")].map(src).map((image) => /(champion\/\w+|item\/\d+|SummonerFlash|Electrocute)\.png/.exec(image)?.[1])).toEqual(["champion/MonkeyKing", "champion/Zed", "SummonerFlash", "Electrocute", "item/3089", "item/3020", "item/3363"]);
      expect(name?.parentElement).toHaveClass("max-sm:ml-auto", "sm:order-last");
      expect(name?.parentElement?.parentElement).toHaveClass("max-sm:flex", "max-sm:w-full", "sm:contents");
      expect((name as HTMLElement).compareDocumentPosition(toggleOf(row) as HTMLElement) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      // Outside the button, whose name stays the one of the match.
      expect(toggleOf(row)).not.toContainElement(name);
      expect(toggleOf(row)).toHaveAccessibleName("Détail du match\u00a0: Wukong, 9 / 2 / 7");
    });

    it("names the champion in front as Data Dragon does, or as the match does when Data Dragon does not know it", async () => {
      listed([
        match("a", at, { win: false, players: facing({ championId: 62, championName: "MonkeyKing" }) }),
        match("b", at, { win: false, players: facing({ championId: 950, championName: "Naafiri" }) }),
      ]);

      await show();

      expect(rows().map((row) => spoken(row)?.textContent)).toEqual(["contre Wukong", "contre Naafiri"]);
      expect(rows().map((row) => portraits(row).map((image) => /champion\/(\w+)\.png/.exec(image)?.[1]))).toEqual([
        ["MonkeyKing", "MonkeyKing"],
        ["MonkeyKing", "Naafiri"],
      ]);
    });

    it("draws the player in front whatever the side of the profile and the order of the match", async () => {
      // The player of the profile at the bottom of the blue side, in a match listed the other way round.
      const players = lanedPlayers({ 3: { puuid: PUUID }, 8: zed, 2: { championId: 950, championName: "Naafiri" } }).reverse();
      listed([match("a", at, { players })]);

      await show();

      expect(rows().map((row) => spoken(row)?.textContent)).toEqual(["contre Zed"]);
    });

    it("draws the player in front of a remake too", async () => {
      listed([match("a", at, { remake: true, durationSeconds: 190, players: facing(zed) })]);

      await show();

      expect(rows().map((row) => spoken(row)?.textContent)).toEqual(["contre Zed"]);
    });

    it("draws the player in front on a row that has no detail to unfold", async () => {
      // Both sides lost: not two teams to lay out, but the posts are there.
      listed([match("a", at, { win: false, players: facing(zed).map((one) => ({ ...one, win: false })) })]);

      await show();

      expect(expanded()).toEqual([null]);
      expect(rows().map((row) => spoken(row)?.textContent)).toEqual(["contre Zed"]);
      expect(portraits(rows()[0] as HTMLElement)).toHaveLength(2);
    });

    it.each<[string, Partial<MatchRow>]>([
      ["whose players could not be read", { players: null }],
      ["the player of the profile is not among the players of", { players: lanedPlayers({ 2: zed }) }],
      // ARAM: ten players, none with a post.
      ["played in a mode without posts", { players: tenPlayers({ 2: zed, 7: { puuid: PUUID, win: false } }) }],
      ["where the player of the profile has no post", { players: facing(zed, { 7: { puuid: PUUID, win: false, position: "" } }) }],
      ["where nobody of the other team has the post", { players: facing(zed, { 2: { ...zed, position: "" } }) }],
      ["where two players of the other team have the post", { players: facing(zed, { 3: { ...zed, position: "MIDDLE" } }) }],
      ["where only a teammate shares the post", { players: facing(zed, { 2: { ...zed, position: "" }, 8: { ...zed, position: "MIDDLE" } }) }],
      // Arena: pairs, and no posts.
      ["played in more than two teams", { players: Array.from({ length: 16 }, (_, index) => player({ ...zed, puuid: index === 0 ? PUUID : `p${index}`, teamId: (index % 8) + 1 })) }],
    ])("draws nobody in front for a match %s", async (_what, over) => {
      listed([match("a", at, { win: false, ...over })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect(spoken(row)).toBeNull();
      expect(within(row).queryByText("vs")).not.toBeInTheDocument();
      // The champion of the player alone: no second portrait, no empty frame of one either.
      expect(portraits(row)).toHaveLength(1);
      expect(row.querySelectorAll(".size-10")).toHaveLength(1);
      expect(row).toHaveTextContent("9 / 2 / 7");
    });

    it("decides for each row on its own", async () => {
      listed([match("a", at, { win: false, players: facing(zed) }), match("b", at), match("c", at, { win: false, players: facing({ championId: 62, championName: "MonkeyKing" }) })]);

      await show();

      expect(rows().map((row) => spoken(row)?.textContent ?? null)).toEqual(["contre Zed", null, "contre Wukong"]);
    });
  });

  describe("figures of a row", () => {
    const at = "2026-12-23T10:00:00.000Z";
    /** The player of the profile in a match of ten: 8 kills and 5 assists out of the 21 kills of the red side. */
    const played = (overs: Parameters<typeof tenPlayers>[0] = {}) =>
      tenPlayers({ 5: { kills: 13 }, 6: { kills: 0 }, 7: { puuid: PUUID, win: false, kills: 8, assists: 5 }, 8: { kills: 0 }, 9: { kills: 0 }, ...overs });
    /** What a row writes under its score, the last thing it writes in bold; nothing when the score stands alone. */
    const underScore = (row: HTMLElement) => [...row.querySelectorAll("strong")].at(-1)?.nextElementSibling ?? null;
    /** The minions of a row and, in an element of its own right under them, their rate. */
    const minions = (row: HTMLElement) => {
      const cs = within(row).getByText(/ CS$/);
      return [cs.textContent, cs.nextElementSibling?.textContent ?? null];
    };
    /** The line under the score of each row, then its minions and their rate. */
    const figures = () => rows().map((row) => [underScore(row)?.textContent ?? null, ...minions(row)]);

    it("colours the ratio by its value, and leaves the share of kills after it in grey", async () => {
      // 8 kills and 5 assists of the 21 kills of the side, whatever the row says of its own score.
      const scored = (matchId: string, kills: number, deaths: number, assists: number) => match(matchId, at, { win: false, kills, deaths, assists, players: played() });
      listed([scored("a", 1, 2, 0), scored("b", 1, 1, 0), scored("c", 3, 2, 2), scored("d", 4, 2, 2), scored("e", 5, 2, 4), scored("f", 6, 2, 4), scored("g", 20, 1, 7), scored("h", 2, 0, 3)]);

      await show();

      const lines = rows().map((row) => {
        const line = underScore(row) as HTMLElement;
        const ratio = line.firstElementChild as HTMLElement;
        return [ratio.textContent, ratio.className, line.textContent, line.className, line.children.length, ratio.tagName];
      });
      const grey = "text-xs text-ink-muted";
      expect(lines).toEqual([
        // Grey under 1.
        ["0,5 KDA", "text-ink-muted", "0,5 KDA · 62\u00a0% KP", grey, 1, "SPAN"],
        // White from 1 to less than 3.
        ["1,0 KDA", "text-ink", "1,0 KDA · 62\u00a0% KP", grey, 1, "SPAN"],
        ["2,5 KDA", "text-ink", "2,5 KDA · 62\u00a0% KP", grey, 1, "SPAN"],
        // Blue from 3 to less than 5.
        ["3,0 KDA", "text-win", "3,0 KDA · 62\u00a0% KP", grey, 1, "SPAN"],
        ["4,5 KDA", "text-win", "4,5 KDA · 62\u00a0% KP", grey, 1, "SPAN"],
        // Gold from 5, and for a match without a death.
        ["5,0 KDA", "text-gold", "5,0 KDA · 62\u00a0% KP", grey, 1, "SPAN"],
        ["27,0 KDA", "text-gold", "27,0 KDA · 62\u00a0% KP", grey, 1, "SPAN"],
        ["KDA parfait", "text-gold", "KDA parfait · 62\u00a0% KP", grey, 1, "SPAN"],
      ]);
    });

    it("colours the ratio that stands alone too", async () => {
      listed([match("a", at, { kills: 0, deaths: 4, assists: 2 }), match("b", at, { kills: 4, deaths: 0, assists: 2 }), match("c", at)]);

      await show();

      expect(rows().map((row) => [underScore(row)?.firstElementChild?.textContent, underScore(row)?.firstElementChild?.className, underScore(row)?.textContent])).toEqual([
        ["0,5 KDA", "text-ink-muted", "0,5 KDA"],
        ["KDA parfait", "text-gold", "KDA parfait"],
        ["8,0 KDA", "text-gold", "8,0 KDA"],
      ]);
    });

    it("goes by the decimal the ratio is written with, not by the ratio itself", async () => {
      // 2,96 and 4,96: written "3,0" and "5,0", in the colour of what is read. 4,92: written "4,9", still blue.
      listed([
        match("a", at, { kills: 40, deaths: 25, assists: 34 }),
        match("b", at, { kills: 60, deaths: 25, assists: 64 }),
        match("c", at, { kills: 60, deaths: 25, assists: 63 }),
      ]);

      await show();

      expect(rows().map((row) => [underScore(row)?.firstElementChild?.textContent, underScore(row)?.firstElementChild?.className])).toEqual([
        ["3,0 KDA", "text-win"],
        ["5,0 KDA", "text-gold"],
        ["4,9 KDA", "text-win"],
      ]);
    });

    it("writes the minions per minute under the minions, each on its own line", async () => {
      listed([
        match("a", at, { cs: 189, durationSeconds: 1575 }),
        match("b", at, { cs: 231, durationSeconds: 1694 }),
        // A support; a match over the hour.
        match("c", at, { cs: 24, durationSeconds: 1694 }),
        match("d", at, { cs: 412, durationSeconds: 3727 }),
        match("e", at, { cs: 0 }),
      ]);

      await show();

      expect(figures().map(([, cs, rate]) => [cs, rate])).toEqual([
        ["189 CS", "7,2/min"],
        ["231 CS", "8,2/min"],
        ["24 CS", "0,9/min"],
        ["412 CS", "6,6/min"],
        ["0 CS", "0,0/min"],
      ]);
      // Two lines and nothing else in their column: the vision score is gone.
      for (const row of rows()) {
        const cs = within(row).getByText(/ CS$/);
        expect(cs.parentElement?.children).toHaveLength(2);
        expect(cs.textContent).not.toContain("/min");
      }
      expect(list().textContent).not.toMatch(/vision/i);
    });

    it("writes a rate of zero, not a broken one, for a match that lasted no time", async () => {
      listed([match("a", at, { cs: 189, durationSeconds: 0 })]);

      await show();

      expect(figures()).toEqual([["8,0 KDA", "189 CS", "0,0/min"]]);
      expect(list().textContent).not.toMatch(/NaN|∞|Infinity/);
    });

    it("writes next to the ratio the share of the kills of their team the player took part in", async () => {
      listed([match("a", at, { win: false, kills: 8, deaths: 2, assists: 5, players: played() })]);

      await show();

      expect(figures()).toEqual([["6,5 KDA · 62\u00a0% KP", "231 CS", "8,2/min"]]);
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
      expect(minions(row as HTMLElement)).toEqual(["231 CS", "72,9/min"]);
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

  describe("runes of the player", () => {
    const at = "2026-12-23T10:00:00.000Z";
    const ELECTROCUTE = { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" };
    const SORCERY = { name: "Sorcellerie", image: "perk-images/Styles/7202_Sorcery.png" };
    const PRECISION = { name: "Précision", image: "perk-images/Styles/7201_Precision.png" };
    /** The player of the profile among the ten, with these runes or those of the others. */
    const withMe = (over: Parameters<typeof player>[0] = {}) => tenPlayers({ 7: { puuid: PUUID, win: false, ...over } });
    /** The two slots of the runes of a row, the keystone first, or none. */
    const runeSlots = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>("span.size-7.rounded-full")];
    /** The items of a row, and what stands on their left in the block they share: the spells and the runes, or nothing. */
    const itemsOf = (row: HTMLElement) => row.querySelector(".grid.grid-cols-3")?.parentElement as HTMLElement;
    const sideOf = (row: HTMLElement) => itemsOf(row).previousElementSibling;

    beforeEach(() => {
      jest.mocked(getRunes).mockResolvedValue(new Map([[8112, ELECTROCUTE], [8200, SORCERY], [8000, PRECISION]]));
    });

    it("draws the keystone and the secondary tree of the player of the profile, named in French", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);

      await show();

      const [row] = rows() as [HTMLElement];
      const slots = runeSlots(row);
      expect(slots).toHaveLength(2);
      const [keystone, tree] = slots.map((one) => one.querySelector("img") as HTMLImageElement);
      expect(keystone).toHaveAttribute("alt", "Électrocution");
      // The name is in the tip, which a finger can open: no `title`, that a mouse alone shows.
      expect(keystone).not.toHaveAttribute("title");
      expect(src(keystone as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/Domination/Electrocute/Electrocute.png");
      expect(tree).toHaveAttribute("alt", "Sorcellerie");
      expect(tree).not.toHaveAttribute("title");
      expect(src(tree as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/7202_Sorcery.png");
      // A screen reader has both by their name.
      expect(within(row).getByRole("img", { name: "Électrocution" })).toBe(keystone);
      expect(within(row).getByRole("img", { name: "Sorcellerie" })).toBe(tree);
      expect(getRunes).toHaveBeenCalledWith("16.24.1");
    });

    it("draws them one over the other, as tall as an item, the emblem of the tree with a little room", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);

      await show();

      const [keystone, tree] = runeSlots(rows()[0] as HTMLElement) as [HTMLElement, HTMLElement];
      expect(keystone.parentElement).toBe(tree.parentElement);
      expect(keystone.parentElement).toHaveClass("flex", "flex-col", "gap-1");
      expect(keystone.parentElement?.children).toHaveLength(2);
      for (const one of [keystone, tree]) expect(one).toHaveClass("block", "size-7", "rounded-full");
      for (const image of [keystone, tree].map((one) => one.querySelector("img"))) {
        expect(image).toHaveAttribute("width", "28");
        expect(image).toHaveAttribute("height", "28");
      }
      expect(keystone.querySelector("img")).not.toHaveClass("p-1");
      expect(tree.querySelector("img")).toHaveClass("p-1");
    });

    it("draws them on the left of the items, after the champion and the figures of the player", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect([...row.querySelectorAll("img")].map(src).map((image) => /(champion\/\w+|item\/\d+|SummonerFlash|Electrocute|7202_Sorcery)\.png/.exec(image)?.[1])).toEqual([
        "champion/MonkeyKing",
        "SummonerFlash",
        "Electrocute",
        "7202_Sorcery",
        "item/3089",
        "item/3020",
        "item/3363",
      ]);
      // With the spells, just before the items, in the same line of the row.
      const block = runeSlots(row)[0]?.parentElement?.parentElement as HTMLElement;
      expect(block).toBe(sideOf(row));
      expect(block).toHaveClass("flex", "shrink-0", "gap-1");
      // The runes are the last of the two columns.
      expect(block.children).toHaveLength(2);
      expect(block.lastElementChild).toBe(runeSlots(row)[0]?.parentElement);
      expect(within(row).getByText(fr.profile.matches.cs(231)).compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("shows the tip of a rune under the pointer: its image and its French name, nothing else", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);
      await show();
      const [keystone, tree] = runeSlots(rows()[0] as HTMLElement) as [HTMLElement, HTMLElement];
      const tip = () => screen.queryByRole("tooltip");

      fireEvent.pointerEnter(keystone);

      // Neither a price nor a line of text: the name alone, next to the image.
      expect(tip()?.textContent).toBe("Électrocution");
      expect(tip()?.querySelector("p")).toBeNull();
      expect([...(tip()?.querySelectorAll("img") ?? [])].map(src)).toEqual([expect.stringContaining("/cdn/img/perk-images/Styles/Domination/Electrocute/Electrocute.png")]);
      expect(tip()?.querySelector("img")).toHaveAttribute("alt", "");

      fireEvent.pointerLeave(keystone);
      expect(tip()).not.toBeInTheDocument();

      fireEvent.pointerEnter(tree);
      expect(tip()?.textContent).toBe("Sorcellerie");
    });

    it("opens the tip of a rune at a touch, and closes it at a touch elsewhere", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);
      await show();
      const [keystone] = runeSlots(rows()[0] as HTMLElement) as [HTMLElement];

      touchOn(keystone);

      expect(screen.getByRole("tooltip")).toHaveTextContent("Électrocution");

      touchDown(document.body);

      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });

    it("draws the runes of the player of the profile, not those of another player of the match", async () => {
      const players = tenPlayers({ 0: { keystone: 8000, secondaryStyle: 8000 }, 7: { puuid: PUUID, win: false, keystone: 8112, secondaryStyle: 8000 } });
      listed([match("a", at, { win: false, players })]);

      await show();

      expect(runeSlots(rows()[0] as HTMLElement).map((one) => one.querySelector("img")?.getAttribute("alt"))).toEqual(["Électrocution", "Précision"]);
    });

    it("draws the runes of each row from its own match", async () => {
      listed([match("a", at, { win: false, players: withMe() }), match("b", at, { win: false, players: withMe({ keystone: 8000, secondaryStyle: 8112 }) })]);

      await show();

      expect(rows().map((row) => runeSlots(row).map((one) => one.querySelector("img")?.getAttribute("alt")))).toEqual([
        ["Électrocution", "Sorcellerie"],
        ["Précision", "Électrocution"],
      ]);
    });

    it.each([
      ["the keystone", { keystone: 9999 }, [null, "Sorcellerie"]],
      ["the secondary tree", { secondaryStyle: 9999 }, ["Électrocution", null]],
    ])("keeps both slots, one empty, when Data Dragon knows one rune of the two but not %s", async (_label, runes, names) => {
      listed([match("a", at, { win: false, players: withMe(runes) })]);

      await show();

      const slots = runeSlots(rows()[0] as HTMLElement);
      expect(slots).toHaveLength(2);
      expect(slots.map((one) => one.querySelector("img")?.getAttribute("alt") ?? null)).toEqual(names);
      for (const [index, name] of names.entries()) if (name === null) expect(slots[index]).toBeEmptyDOMElement();
    });

    it.each<[string, Parameters<typeof player>[0], Map<number, { name: string; image: string }> | null]>([
      ["the match was played in a mode without runes", { keystone: 0, secondaryStyle: 0 }, null],
      ["Data Dragon knows neither of the two", { keystone: 9999, secondaryStyle: 9998 }, null],
      ["Data Dragon gave no rune at all", {}, new Map()],
    ])("draws no slot of rune at all, and keeps the spells and the items, when %s", async (_label, runes, known) => {
      if (known) jest.mocked(getRunes).mockResolvedValue(known);
      listed([match("a", at, { win: false, players: withMe(runes) })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect(runeSlots(row)).toHaveLength(0);
      expect(row.querySelector(".rounded-full")).toBeNull();
      expect([...row.querySelectorAll("img")].map(src).some((image) => image.includes("perk-images"))).toBe(false);
      expect([...row.querySelectorAll("img")].map(src).filter((image) => image.includes("/img/item/"))).toHaveLength(3);
      // The spells stay, alone on the left of the items: no column is kept for the runes.
      expect(sideOf(row)?.children).toHaveLength(1);
      expect(sideOf(row)?.firstElementChild?.children).toHaveLength(2);
      expect(within(row).getByRole("img", { name: "Saut éclair" })).toBeInTheDocument();
    });

    it.each<[string, MatchRow["players"]]>([
      ["the players of the match could not be read", null],
      ["the player of the profile is not among them", tenPlayers()],
    ])("draws no rune and no slot when %s", async (_label, players) => {
      listed([match("a", at, { players })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect(runeSlots(row)).toHaveLength(0);
      expect(row.querySelector(".rounded-full")).toBeNull();
      expect(within(row).queryByRole("img", { name: "Électrocution" })).not.toBeInTheDocument();
      expect([...row.querySelectorAll("img")].map(src).some((image) => image.includes("perk-images"))).toBe(false);
      expect([...row.querySelectorAll("img")].map(src).filter((image) => image.includes("/img/item/"))).toHaveLength(3);
      // The items are alone in their block.
      expect(sideOf(row)).toBeNull();
    });

    it("draws the runes of a remake as well", async () => {
      listed([match("a", at, { remake: true, players: withMe() })]);

      await show();

      expect(runeSlots(rows()[0] as HTMLElement).map((one) => one.querySelector("img")?.getAttribute("alt"))).toEqual(["Électrocution", "Sorcellerie"]);
    });
  });

  describe("summoner spells of the player", () => {
    const at = "2026-12-23T10:00:00.000Z";
    const FLASH = { name: "Saut éclair", image: "SummonerFlash.png" };
    const IGNITE = { name: "Embrasement", image: "SummonerDot.png" };
    const SMITE = { name: "Châtiment", image: "SummonerSmite.png" };
    /** The player of the profile among the ten, with these spells or those of the others: 4 and 14. */
    const withMe = (over: Parameters<typeof player>[0] = {}) => tenPlayers({ 7: { puuid: PUUID, win: false, ...over } });
    const itemsOf = (row: HTMLElement) => row.querySelector(".grid.grid-cols-3")?.parentElement as HTMLElement;
    /** What stands on the left of the items of a row, in the block they share: the spells, then the runes. */
    const sideOf = (row: HTMLElement) => itemsOf(row).previousElementSibling;
    /** The slots of the spells of a row, the first spell first, or none. */
    const spellSlots = (row: HTMLElement) => [...(sideOf(row)?.firstElementChild?.children ?? [])] as HTMLElement[];
    const names = (row: HTMLElement) => spellSlots(row).map((one) => one.querySelector("img")?.getAttribute("alt") ?? null);

    beforeEach(() => {
      jest.mocked(getSummonerSpells).mockResolvedValue(new Map([[4, FLASH], [14, IGNITE], [11, SMITE]]));
    });

    it("draws the two spells of the player of the profile, named in French", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);

      await show();

      const [row] = rows() as [HTMLElement];
      const slots = spellSlots(row);
      expect(slots).toHaveLength(2);
      const [first, second] = slots.map((one) => one.querySelector("img") as HTMLImageElement);
      expect(first).toHaveAttribute("alt", "Saut éclair");
      expect(first).not.toHaveAttribute("title");
      expect(src(first as Element)).toContain(spellUrl("16.24.1", "SummonerFlash.png"));
      expect(src(first as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/spell/SummonerFlash.png");
      expect(second).toHaveAttribute("alt", "Embrasement");
      expect(second).not.toHaveAttribute("title");
      expect(src(second as Element)).toContain(spellUrl("16.24.1", "SummonerDot.png"));
      // A screen reader has both by their name.
      expect(within(row).getByRole("img", { name: "Saut éclair" })).toBe(first);
      expect(within(row).getByRole("img", { name: "Embrasement" })).toBe(second);
      expect(getSummonerSpells).toHaveBeenCalledWith("16.24.1");
    });

    it("draws them one over the other, as tall as an item, in square slots with round corners", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);

      await show();

      const [first, second] = spellSlots(rows()[0] as HTMLElement) as [HTMLElement, HTMLElement];
      expect(first.parentElement).toBe(second.parentElement);
      expect(first.parentElement).toHaveClass("flex", "flex-col", "gap-1");
      for (const one of [first, second]) {
        expect(one).toHaveClass("block", "size-7", "overflow-hidden", "rounded-md");
        expect(one).not.toHaveClass("rounded-full");
        expect(one.querySelector("img")).toHaveAttribute("width", "28");
        expect(one.querySelector("img")).toHaveAttribute("height", "28");
        // A spell fills its slot: the room is for the emblem of a tree only.
        expect(one.querySelector("img")).not.toHaveClass("p-1");
      }
    });

    it("draws them on the left of the runes, both before the items in one block, a little apart from them", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect([...row.querySelectorAll("img")].map(src).map((image) => /(champion\/\w+|item\/\d+|Summoner\w+|Electrocute)\.png/.exec(image)?.[1])).toEqual([
        "champion/MonkeyKing",
        "SummonerFlash",
        "SummonerDot",
        "Electrocute",
        "item/3089",
        "item/3020",
        "item/3363",
      ]);
      const side = sideOf(row) as HTMLElement;
      const [spells, runes] = [...side.children] as [HTMLElement, HTMLElement];
      expect(side.children).toHaveLength(2);
      expect(spells).toBe(spellSlots(row)[0]?.parentElement);
      expect(runes.querySelectorAll("span.rounded-full")).toHaveLength(2);
      expect(spells.querySelector(".rounded-full")).toBeNull();
      // One block with the items, which go to the next line together on a narrow screen.
      expect(side.parentElement).toBe(itemsOf(row).parentElement);
      expect(side.parentElement?.children).toHaveLength(2);
      expect(side.parentElement).toHaveClass("flex", "shrink-0", "items-center", "gap-3");
      expect(side.parentElement).not.toHaveClass("gap-2");
      expect(within(row).getByText(fr.profile.matches.cs(231)).compareDocumentPosition(side) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("shows the tip of a spell under the pointer: its image and its French name, nothing else", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);
      await show();
      const [first, second] = spellSlots(rows()[0] as HTMLElement) as [HTMLElement, HTMLElement];
      const tip = () => screen.queryByRole("tooltip");

      fireEvent.pointerEnter(first);

      expect(tip()?.textContent).toBe("Saut éclair");
      expect(tip()?.querySelector("p")).toBeNull();
      expect([...(tip()?.querySelectorAll("img") ?? [])].map(src)).toEqual([expect.stringContaining("/cdn/16.24.1/img/spell/SummonerFlash.png")]);

      fireEvent.pointerEnter(second);
      expect(screen.getAllByRole("tooltip")).toHaveLength(1);
      expect(tip()?.textContent).toBe("Embrasement");

      fireEvent.pointerLeave(second);
      expect(tip()).not.toBeInTheDocument();
    });

    it("opens the tip of a spell at a touch, keeps it when the finger lifts, and closes it at a touch elsewhere", async () => {
      listed([match("a", at, { win: false, players: withMe() })]);
      await show();
      const [first] = spellSlots(rows()[0] as HTMLElement) as [HTMLElement];

      touchOn(first);
      expect(screen.getByRole("tooltip")).toHaveTextContent("Saut éclair");

      // A touch on the slot itself keeps it.
      touchDown(first);
      expect(screen.getByRole("tooltip")).toHaveTextContent("Saut éclair");

      touchDown(document.body);
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });

    it("shows no tip for the empty slot of a spell Data Dragon does not know", async () => {
      listed([match("a", at, { win: false, players: withMe({ summonerSpells: [9999, 14] }) })]);
      await show();
      const [unknown] = spellSlots(rows()[0] as HTMLElement) as [HTMLElement];

      fireEvent.pointerEnter(unknown);

      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });

    it("draws the spells of the player of the profile, in their order, not those of another player of the match", async () => {
      const players = tenPlayers({ 0: { summonerSpells: [11, 11] }, 7: { puuid: PUUID, win: false, summonerSpells: [14, 4] } });
      listed([match("a", at, { win: false, players })]);

      await show();

      expect(names(rows()[0] as HTMLElement)).toEqual(["Embrasement", "Saut éclair"]);
    });

    it("draws the spells of each row from its own match", async () => {
      listed([match("a", at, { win: false, players: withMe() }), match("b", at, { win: false, players: withMe({ summonerSpells: [11, 4] }) })]);

      await show();

      expect(rows().map(names)).toEqual([
        ["Saut éclair", "Embrasement"],
        ["Châtiment", "Saut éclair"],
      ]);
    });

    it.each<[string, [number, number], (string | null)[]]>([
      ["the first", [9999, 14], [null, "Embrasement"]],
      ["the second", [4, 9999], ["Saut éclair", null]],
      ["either", [9999, 9998], [null, null]],
    ])("keeps both slots, empty for a spell Data Dragon does not know: %s", async (_label, summonerSpells, expected) => {
      listed([match("a", at, { win: false, players: withMe({ summonerSpells }) })]);

      await show();

      const [row] = rows() as [HTMLElement];
      const slots = spellSlots(row);
      expect(slots).toHaveLength(2);
      expect(names(row)).toEqual(expected);
      for (const [index, name] of expected.entries()) if (name === null) expect(slots[index]).toBeEmptyDOMElement();
      for (const one of slots) expect(one).toHaveClass("size-7", "rounded-md");
      // The runes are still on their right.
      expect(sideOf(row)?.children).toHaveLength(2);
    });

    it("keeps both slots, empty, when Data Dragon gave no spell at all", async () => {
      jest.mocked(getSummonerSpells).mockResolvedValue(new Map());
      listed([match("a", at, { win: false, players: withMe() })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect(spellSlots(row)).toHaveLength(2);
      for (const one of spellSlots(row)) expect(one).toBeEmptyDOMElement();
      expect([...row.querySelectorAll("img")].map(src).some((image) => image.includes("/img/spell/"))).toBe(false);
    });

    it("keeps the spells, and no slot of rune, in a mode without runes", async () => {
      listed([match("a", at, { win: false, players: withMe({ keystone: 0, secondaryStyle: 0 }) })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect(names(row)).toEqual(["Saut éclair", "Embrasement"]);
      expect(sideOf(row)?.children).toHaveLength(1);
      expect(row.querySelector(".rounded-full")).toBeNull();
      expect([...row.querySelectorAll("img")].map(src).some((image) => image.includes("perk-images"))).toBe(false);
    });

    it.each<[string, MatchRow["players"]]>([
      ["the players of the match could not be read", null],
      ["the player of the profile is not among them", tenPlayers()],
    ])("draws no spell, no rune and no slot when %s", async (_label, players) => {
      listed([match("a", at, { players })]);

      await show();

      const [row] = rows() as [HTMLElement];
      expect(sideOf(row)).toBeNull();
      expect(spellSlots(row)).toHaveLength(0);
      expect(itemsOf(row).parentElement?.children).toHaveLength(1);
      expect(within(row).queryByRole("img", { name: "Saut éclair" })).not.toBeInTheDocument();
      expect([...row.querySelectorAll("img")].map(src).some((image) => /\/img\/spell\/|perk-images/.test(image))).toBe(false);
      expect([...row.querySelectorAll("img")].map(src).filter((image) => image.includes("/img/item/"))).toHaveLength(3);
    });

    it("draws the spells of a remake as well", async () => {
      listed([match("a", at, { remake: true, players: withMe() })]);

      await show();

      expect(names(rows()[0] as HTMLElement)).toEqual(["Saut éclair", "Embrasement"]);
    });
  });

  describe("items of Data Dragon", () => {
    const at = "2026-12-23T10:00:00.000Z";
    const tip = () => screen.queryByRole("tooltip");
    const itemImages = (within_: HTMLElement) => [...within_.querySelectorAll("img")].filter((image) => /\/img\/item\//.test(src(image)));
    /** The items that the list hands to the browser for its tips, by id. */
    const handed = async (queue: Parameters<typeof show>[0] = "all") => {
      const drawn = await MatchList({ puuid: PUUID, userId: USER, queue, tab: "matchs", count: 20, path: PATH });
      expect(drawn.type).toBe(TipsProvider);
      return drawn.props as { items: Record<number, GameItem> };
    };

    it("asks Data Dragon for the items of the version of the game", async () => {
      listed([match("a", at)]);

      await show();

      expect(getItems).toHaveBeenCalledTimes(1);
      expect(getItems).toHaveBeenCalledWith("16.24.1");
    });

    it("names the image of each item it knows in French, and leaves the others without a name", async () => {
      listed([match("a", at)]);

      await show();

      const [row] = rows();
      expect(itemImages(row as HTMLElement).map((image) => [/item\/(\d+)\.png/.exec(src(image))?.[1], image.getAttribute("alt")])).toEqual([
        ["3089", "Coiffe de Rabadon"],
        ["3020", "Chaussures de sorcier"],
        ["3363", ""],
      ]);
      expect(within(row as HTMLElement).getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual(["Coiffe de Rabadon", "Chaussures de sorcier"]);
    });

    it("shows the tip of an item of a row under the pointer, and takes it away after", async () => {
      listed([match("a", at)]);
      await show();
      const slot = within(rows()[0] as HTMLElement).getByRole("img", { name: "Coiffe de Rabadon" }).parentElement as HTMLElement;
      expect(tip()).not.toBeInTheDocument();

      fireEvent.pointerEnter(slot);

      const shown = tip() as HTMLElement;
      expect(within(shown).getByText("Coiffe de Rabadon")).toBeInTheDocument();
      expect(within(shown).getByText(/^3\s600 or$/)).toBeInTheDocument();
      // A statistic the game has an icon for: the figure takes the colour of the icon.
      expect(within(shown).getByText("120")).toHaveClass("text-stat-magic");
      expect(shown.querySelector("p")?.textContent).toBe("120 puissance");
      expect(src(shown.querySelector("img") as Element)).toContain("/cdn/16.24.1/img/item/3089.png");

      fireEvent.pointerLeave(slot);

      expect(tip()).not.toBeInTheDocument();
    });

    it("shows no tip for an empty slot or an item it does not know", async () => {
      listed([match("a", at)]);
      await show();

      const grid = itemImages(rows()[0] as HTMLElement)[0]?.parentElement?.parentElement as HTMLElement;
      const trinket = itemImages(rows()[0] as HTMLElement)[2]?.parentElement as HTMLElement;
      for (const slot of [grid.children[2] as HTMLElement, trinket]) {
        fireEvent.pointerEnter(slot);
        expect(tip()).not.toBeInTheDocument();
      }
    });

    it("hands to the browser the items of the rows listed, and no other", async () => {
      listed([match("a", at), match("b", at, { items: [1001, 3089, 0, 0, 0, 0, 3363] })]);

      const { items } = await handed();

      // Neither the 6655 that no match shows, nor the 3363 and the empty slot that Data Dragon does not know.
      expect(Object.keys(items).map(Number).sort((a, b) => a - b)).toEqual([1001, 3020, 3089]);
      expect(items[3089]).toEqual(gameItem("Coiffe de Rabadon", 3600));
      expect(items[1001]).toEqual(gameItem("Bottes", 300));
    });

    it("hands the items of the ten players of each match too", async () => {
      const players = tenPlayers({ 2: { items: [6655, 0, 0, 0, 0, 0, 0] }, 7: { puuid: PUUID, win: false }, 9: { items: [1001, 0, 0, 0, 0, 0, 3363] } });
      listed([match("a", at, { win: false, items: [0, 0, 0, 0, 0, 0, 0], players }), match("b", at, { items: [0, 0, 0, 0, 0, 0, 0], players: null })]);

      const { items } = await handed();

      // 3089 and 3020 are those of the eight other players.
      expect(Object.keys(items).map(Number).sort((a, b) => a - b)).toEqual([1001, 3020, 3089, 6655]);
    });

    it("hands no item when no match shows one that Data Dragon knows", async () => {
      listed([match("a", at, { items: [0, 0, 0, 0, 0, 0, 3363] })]);

      expect((await handed()).items).toEqual({});
    });

    it("names and explains the items of the players of a match unfolded", async () => {
      const players = tenPlayers({ 2: { gameName: "Lux", items: [6655, 0, 0, 0, 0, 0, 0] }, 7: { puuid: PUUID, gameName: "Moi", win: false } });
      listed([match("a", at, { win: false, players })]);
      await show();

      await press(rows()[0]);

      const lux = within(rows()[0] as HTMLElement).getByText("Lux").closest("li") as HTMLElement;
      const luden = within(lux).getByRole("img", { name: "Tempête de Luden" });
      fireEvent.pointerEnter(luden.parentElement as HTMLElement);
      expect(tip()).toHaveTextContent("Tempête de Luden");
      expect(within(tip() as HTMLElement).getByText(/^2\s850 or$/)).toBeInTheDocument();
      expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    });

    it("draws the items without a name and without a tip when Data Dragon gives none", async () => {
      jest.mocked(getItems).mockResolvedValue(new Map());
      listed([match("a", at)]);

      await show();

      const images = itemImages(rows()[0] as HTMLElement);
      expect(images.map((image) => image.getAttribute("alt"))).toEqual(["", "", ""]);
      fireEvent.pointerEnter(images[0]?.parentElement as HTMLElement);
      expect(tip()).not.toBeInTheDocument();
      expect(rows()).toHaveLength(1);
    });

    it("draws no tip, and wraps nothing, where there is no match to list", async () => {
      listed([]);

      const drawn = await MatchList({ puuid: PUUID, userId: USER, queue: "all", tab: "matchs", count: 20, path: PATH });

      expect(drawn.type).not.toBe(TipsProvider);
    });
  });

  it("explains the missing LP where ranked matches can be listed", async () => {
    listed([match("a", "2026-12-23T10:00:00.000Z")]);

    const { unmount } = await show("solo");
    expect(screen.getByText(plain(fr.profile.matches.lpNote))).toBeInTheDocument();
    unmount();

    listed([match("a", "2026-12-23T10:00:00.000Z", { queueId: 400 })]);
    await show("normal");
    expect(screen.queryByText(plain(fr.profile.matches.lpNote))).not.toBeInTheDocument();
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

    it("keeps the open tab of the profile in the longer list", async () => {
      listed(some, true);

      await show("flex", undefined, 30, "champions");

      expect(more()).toHaveAttribute("href", `${PATH}?file=flex&matchs=40&onglet=champions`);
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
      expect(screen.getByRole("status")).toHaveTextContent(plain(fr.profile.matches.moreProblems.busy));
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
        "Détail du match\u00a0: TwistedFate, 2 / 0 / 5",
        "Détail du match\u00a0: Wukong, 0 / 11 / 1",
      ]);
    });

    it("keeps the name of a button when its match is unfolded", async () => {
      listed([today("EUW1_3", 10)]);
      await show();
      const button = toggleOf(rows()[0] as HTMLElement) as HTMLElement;

      await act(async () => fireEvent.click(button));

      expect(button).toHaveAccessibleName("Détail du match\u00a0: Wukong, 9 / 2 / 7");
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
      // One for each player of the detail, and the one of the row itself.
      expect(within(row as HTMLElement).getAllByRole("list").flatMap((team) => within(team).getAllByRole("img", { name: "Saut éclair" }))).toHaveLength(10);
      expect(within(row as HTMLElement).getAllByRole("img", { name: "Saut éclair" })).toHaveLength(11);
      expect(within(row as HTMLElement).getAllByRole("list").flatMap((team) => within(team).getAllByRole("img", { name: "Électrocution" }))).toHaveLength(10);
      expect(within(row as HTMLElement).getAllByRole("img", { name: "Électrocution" })).toHaveLength(11);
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
