import { render, screen, within } from "@testing-library/react";
import { MasteriesCard } from "@/features/masteries/components/masteries-card";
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
  champions.mockReset().mockResolvedValue(new Map([[103, { id: "Ahri", name: "Ahri" }], [62, { id: "MonkeyKing", name: "Wukong" }]]));
});

describe("MasteriesCard", () => {
  it("names the best champions with their image, the crest of their level and their points", async () => {
    query.mockResolvedValue([{ championId: 103, level: 31, points: 412_345 }, { championId: 62, level: 2, points: 950 }]);

    await show();

    const tiles = within(screen.getByRole("region", { name: fr.profile.masteries.title })).getAllByRole("listitem");
    expect(tiles.map((tile) => tile.textContent)).toEqual(["Ahri412\u00a0k points", "Wukong950 points"]);
    expect(src(tiles[1]?.querySelector("img"))).toContain("/cdn/16.24.1/img/champion/MonkeyKing.png");
    // The crest of the level: the highest one from 10 up, the plain one below 4.
    expect(src(within(tiles[0]!).getByRole("img", { name: "Maîtrise 31" }))).toContain("/masterycrest_level10.png");
    expect(src(within(tiles[1]!).getByRole("img", { name: "Maîtrise 2" }))).toContain("/masterycrest_level0.png");
  });

  it("keeps the points of a champion Data Dragon does not name", async () => {
    champions.mockResolvedValue(new Map());
    query.mockResolvedValue([{ championId: 999, level: 5, points: 5000 }]);

    const { container } = await show();

    expect(screen.getByRole("listitem")).toHaveTextContent(/^5 k points$/);
    expect([...container.querySelectorAll("img")].map(src)).toEqual([expect.stringContaining("/masterycrest_level5.png")]);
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
