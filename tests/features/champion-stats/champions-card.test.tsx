import { render, screen, within } from "@testing-library/react";
import { ChampionsCard, ChampionsSkeleton } from "@/features/champion-stats/components/champions-card";
import { getChampionStats } from "@/features/champion-stats/queries";
import type { ChampionStats } from "@/features/champion-stats/types";
import { getChampionsByKey } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";

jest.mock("@/features/champion-stats/queries", () => ({ getChampionStats: jest.fn() }));

jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(async () => "16.24.1"),
  getChampionsByKey: jest.fn(),
}));

const query = jest.mocked(getChampionStats);
const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
const champion = (championId: number, championName: string, over: Partial<ChampionStats> = {}): ChampionStats => ({
  championId,
  championName,
  games: 6,
  wins: 4,
  losses: 2,
  winrate: 66.7,
  kda: 3.84,
  csPerMinute: 8.1,
  ...over,
});
const show = async (queue: "all" | "solo" | "flex" | "normal" = "solo", after?: Promise<unknown>) => render(await ChampionsCard({ puuid: PUUID, userId: USER, queue, after }));
const rows = () => within(screen.getByRole("region", { name: fr.profile.champions.title })).getAllByRole("listitem");

beforeEach(() => {
  query.mockReset();
  jest.mocked(getChampionsByKey).mockResolvedValue(new Map([[62, { id: "MonkeyKing", name: "Wukong" }]]));
});

describe("ChampionsSkeleton", () => {
  it("holds the place of the five champions under the title of the card, and says that they are loading", () => {
    render(<ChampionsSkeleton />);

    const card = within(screen.getByRole("region", { name: fr.profile.champions.title }));
    expect(card.getByRole("status").textContent).toBe("Chargement\u00a0: Champions");
    // As many rows, as tall, as the list that comes: the card does not grow when it arrives.
    const blocks = [...card.getByRole("status").querySelectorAll('[aria-hidden="true"]')];
    expect(blocks).toHaveLength(5);
    for (const block of blocks) expect(block).toHaveClass("h-11");
    expect(query).not.toHaveBeenCalled();
  });
});

describe("ChampionsCard", () => {
  it("lists the champions of the queue with their figures, and says what they are computed from", async () => {
    query.mockResolvedValue({
      champions: [
        champion(62, "MonkeyKing"),
        champion(4, "TwistedFate", { games: 1, wins: 0, losses: 1, winrate: 0, kda: null }),
        champion(7, "Leblanc", { games: 2, winrate: 50 }),
      ],
    });

    await show("flex");

    expect(query).toHaveBeenCalledWith(PUUID, "flex", USER);
    expect(screen.getByText("Flex")).toBeInTheDocument();
    expect(rows().map((row) => row.textContent)).toEqual([
      "Wukong3,8 KDA · 8,1 CS/min67\u00a0%6 matchs",
      // Without Data Dragon's name, the one of the match; a player who never died has no ratio.
      "TwistedFateKDA parfait · 8,1 CS/min0\u00a0%1 match",
      "Leblanc3,8 KDA · 8,1 CS/min50\u00a0%2 matchs",
    ]);
    expect(decodeURIComponent(rows()[0]?.querySelector("img")?.getAttribute("src") ?? "")).toContain("/img/champion/MonkeyKing.png");
    expect(screen.getByText("67 %")).toHaveClass("text-win");
    expect(screen.getByText("0 %")).toHaveClass("text-loss");
    expect(screen.getByText("50 %")).toHaveClass("text-ink");
  });

  it("colours the KDA of each champion by its value, and leaves the minions per minute in grey", async () => {
    query.mockResolvedValue({
      champions: [
        champion(1, "Annie", { kda: 0.5 }),
        champion(2, "Olaf", { kda: 1 }),
        champion(3, "Galio", { kda: 2.96 }),
        champion(4, "TwistedFate", { kda: 3 }),
        champion(5, "XinZhao", { kda: 5 }),
      ],
    });

    await show();

    const ratios = rows().map((row) => {
      const ratio = within(row).getByText(/KDA/);
      return [ratio.textContent, ratio.tagName, ratio.className, ratio.parentElement?.textContent, ratio.parentElement?.className];
    });
    expect(ratios).toEqual([
      ["0,5 KDA", "SPAN", "text-ink-muted", "0,5 KDA · 8,1 CS/min", "text-xs text-ink-muted"],
      ["1,0 KDA", "SPAN", "text-ink", "1,0 KDA · 8,1 CS/min", "text-xs text-ink-muted"],
      // 2,96 is written "3,0": the colour of the figure read.
      ["3,0 KDA", "SPAN", "text-win","3,0 KDA · 8,1 CS/min", "text-xs text-ink-muted"],
      ["3,0 KDA", "SPAN", "text-win", "3,0 KDA · 8,1 CS/min", "text-xs text-ink-muted"],
      ["5,0 KDA", "SPAN", "text-gold", "5,0 KDA · 8,1 CS/min", "text-xs text-ink-muted"],
    ]);
  });

  it("colours in gold the KDA of a champion who never died", async () => {
    query.mockResolvedValue({ champions: [champion(4, "TwistedFate", { kda: null })] });

    await show();

    const ratio = screen.getByText(fr.profile.stats.perfectKda);
    expect(ratio.className).toBe("text-gold");
    expect(ratio.parentElement).toHaveTextContent("KDA parfait · 8,1 CS/min");
  });

  it("names the queue without a count of matches", async () => {
    query.mockResolvedValue({ champions: [champion(62, "MonkeyKing")] });

    await show("all");

    expect(query).toHaveBeenCalledWith(PUUID, "all", USER);
    expect(screen.getByText("Toutes files")).toBeInTheDocument();
    expect(screen.getByText("Toutes files")).toHaveTextContent(/^Toutes files$/);
    expect(rows().map((row) => row.textContent)).toEqual(["Wukong3,8 KDA · 8,1 CS/min67\u00a0%6 matchs"]);
  });

  it("keeps the five most played", async () => {
    query.mockResolvedValue({ champions: Array.from({ length: 8 }, (_, index) => champion(index + 1, `Champion${index + 1}`)) });

    await show();

    expect(rows().map((row) => row.querySelector("strong")?.textContent)).toEqual(["Champion1", "Champion2", "Champion3", "Champion4", "Champion5"]);
  });

  it("waits for the read it is given before asking for its own", async () => {
    let release = () => {};
    const after = new Promise<void>((resolve) => (release = resolve));
    query.mockResolvedValue({ champions: [] });

    const card = show("solo", after);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(query).not.toHaveBeenCalled();
    release();
    await card;

    expect(query).toHaveBeenCalledTimes(1);
  });

  it("says when the queue has no recent match", async () => {
    query.mockResolvedValue({ champions: [] });

    await show("normal");

    expect(screen.getByText("Normal")).toBeInTheDocument();
    expect(screen.getByText(fr.profile.champions.empty)).toBeInTheDocument();
  });

  it("says when the champions could not be read", async () => {
    query.mockResolvedValue("busy");

    await show();

    expect(screen.getByText(fr.profile.sectionProblems.busy.title)).toBeInTheDocument();
  });
});
