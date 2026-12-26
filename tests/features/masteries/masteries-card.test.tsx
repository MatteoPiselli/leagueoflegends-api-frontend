import { render, screen, within } from "@testing-library/react";
import { MasteriesCard, MasteriesSkeleton } from "@/features/masteries/components/masteries-card";
import { getMasteries } from "@/features/masteries/queries";
import { getChampionsByKey } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";

jest.mock("@/features/masteries/queries", () => ({ getMasteries: jest.fn() }));

jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(async () => "16.24.1"),
  getChampionsByKey: jest.fn(),
}));

const query = jest.mocked(getMasteries);
const champions = jest.mocked(getChampionsByKey);
const src = (img: Element | null | undefined) => decodeURIComponent(img?.getAttribute("src") ?? "");
const show = async () => render(await MasteriesCard({ puuid: "p".repeat(78), userId: "discord:1" }));

beforeEach(() => {
  query.mockReset();
  champions.mockReset().mockResolvedValue(new Map([[103, { id: "Ahri", name: "Ahri" }], [62, { id: "MonkeyKing", name: "Wukong" }]]));
});

describe("MasteriesSkeleton", () => {
  it("holds the place of the banners under the title of the card, and says that they are loading", () => {
    render(<MasteriesSkeleton />);

    const card = within(screen.getByRole("region", { name: fr.profile.masteries.title }));
    expect(card.getByRole("status").textContent).toBe("Chargement\u00a0: Maîtrises");
    // One block as tall as a banner.
    const blocks = [...card.getByRole("status").querySelectorAll('[aria-hidden="true"]')];
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toHaveClass("h-42");
    expect(query).not.toHaveBeenCalled();
    expect(champions).not.toHaveBeenCalled();
  });
});

describe("MasteriesCard", () => {
  it("names the best champions with their image, the crest of their level and their points", async () => {
    query.mockResolvedValue([{ championId: 103, level: 31, points: 412_345 }, { championId: 62, level: 2, points: 950 }]);

    await show();

    const tiles = within(screen.getByRole("region", { name: fr.profile.masteries.title })).getAllByRole("listitem");
    expect(tiles.map((tile) => tile.textContent)).toEqual(["Maîtrise 31Ahri412\u00a0k points", "Maîtrise 2Wukong950 points"]);
    expect(src(tiles[1]?.querySelector("img"))).toContain("/cdn/16.24.1/img/champion/MonkeyKing.png");
    // The crest of the level: the highest one from 10 up, the plain one below 4.
    expect(src(tiles[0]?.querySelectorAll("img")[1])).toContain("/masterycrest_level10.png");
    expect(src(tiles[1]?.querySelectorAll("img")[1])).toContain("/masterycrest_level0.png");
  });

  it("writes a name of its own for a champion Data Dragon does not know, and keeps its points", async () => {
    champions.mockResolvedValue(new Map());
    query.mockResolvedValue([{ championId: 999, level: 5, points: 5000 }]);

    const { container } = await show();

    expect(fr.profile.masteries.unknown).toBe("Champion inconnu");
    expect(screen.getByRole("listitem")).toHaveTextContent(/^Maîtrise 5Champion inconnu5 k points$/);
    expect(screen.getByText("Champion inconnu").tagName).toBe("STRONG");
    expect([...container.querySelectorAll("img")].map(src)).toEqual([expect.stringContaining("/masterycrest_level5.png")]);
  });

  it("names the champions it knows next to one it does not", async () => {
    query.mockResolvedValue([{ championId: 103, level: 7, points: 80_000 }, { championId: 999, level: 5, points: 5000 }]);

    await show();

    expect(screen.getAllByRole("listitem").map((tile) => tile.querySelector("strong")?.textContent)).toEqual(["Ahri", "Champion inconnu"]);
  });

  it("says when there is no mastery, without asking for the champions", async () => {
    query.mockResolvedValue([]);

    await show();

    expect(screen.getByText(fr.profile.masteries.empty)).toBeInTheDocument();
    expect(champions).not.toHaveBeenCalled();
  });

  it("says when the masteries could not be read", async () => {
    query.mockResolvedValue("unavailable");

    await show();

    expect(screen.getByText(fr.profile.sectionProblems.unavailable.title)).toBeInTheDocument();
  });
});
