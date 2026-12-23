import { render, screen, within } from "@testing-library/react";
import { PlayedWithCard } from "@/features/insights/components/played-with-card";
import { RolesCard } from "@/features/insights/components/roles-card";
import { getInsights } from "@/features/insights/queries";
import type { Insights } from "@/features/insights/types";
import { fr } from "@/lib/i18n/fr";

jest.mock("@/features/insights/queries", () => ({ getInsights: jest.fn() }));

jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(async () => "16.24.1"),
}));


const query = jest.mocked(getInsights);
const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
const insights = (over: Partial<Insights> = {}): Insights => ({
  summary: { games: 20, wins: 11, losses: 9, winrate: 55, kda: 3.1, csPerMinute: 7.4 },
  byRole: [],
  playedWith: [],
  playedWithGames: 20,
  ...over,
});
const props = { puuid: PUUID, userId: USER, queue: "all" as const };
const src = (img: Element | null | undefined) => decodeURIComponent(img?.getAttribute("src") ?? "");
const rows = (title: string) => within(screen.getByRole("region", { name: title })).getAllByRole("listitem");

beforeEach(() => query.mockReset());

describe("RolesCard", () => {
  it("lists the five posts, the played ones first, with their share of the games", async () => {
    query.mockResolvedValue(
      insights({
        byRole: [
          { role: "MIDDLE", games: 14, winrate: 57.1 },
          { role: "TOP", games: 3, winrate: 66.7 },
          { role: "UTILITY", games: 1, winrate: 0 },
        ],
      }),
    );

    const { container } = render(await RolesCard(props));

    expect(query).toHaveBeenCalledWith(PUUID, "all", USER);
    expect(screen.getByText("Toutes files · 20 matchs")).toBeInTheDocument();
    expect(rows(fr.profile.roles.title).map((row) => row.textContent)).toEqual([
      "Mid14 parties57\u00a0%",
      "Top3 parties67\u00a0%",
      "Support1 partie0\u00a0%",
      "Jungle0 partie–",
      "ADC0 partie–",
    ]);
    // 18 games have a post: the bars share those, not the 20 matches.
    expect([...container.querySelectorAll<HTMLElement>(".bg-share")].map((bar) => bar.style.width)).toEqual([`${(14 / 18) * 100}%`, `${(3 / 18) * 100}%`, `${(1 / 18) * 100}%`, "0%", "0%"]);
  });

  it("says when no match has a post", async () => {
    query.mockResolvedValue(insights());

    render(await RolesCard(props));

    expect(screen.getByText(fr.profile.roles.empty)).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("says when the posts could not be read", async () => {
    query.mockResolvedValue("unavailable");

    render(await RolesCard(props));

    expect(screen.getByText(fr.profile.sectionProblems.unavailable.title)).toBeInTheDocument();
  });
});

describe("PlayedWithCard", () => {
  it("links each teammate to their profile", async () => {
    query.mockResolvedValue(
      insights({
        playedWith: [
          { puuid: "a", gameName: "Lumière", tagLine: "FR1", profileIconId: 4568, games: 8, wins: 5, winrate: 62.5 },
          { puuid: "b", gameName: "Mid Or Feed", tagLine: "2468", profileIconId: null, games: 5, wins: 2, winrate: 40 },
        ],
      }),
    );

    render(await PlayedWithCard({ ...props, queue: "solo" }));

    expect(screen.getByText("Solo/Duo · 20 matchs")).toBeInTheDocument();
    const links = within(screen.getByRole("region", { name: fr.profile.playedWith.title })).getAllByRole("link");
    expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
      [`/summoner/${encodeURIComponent("Lumière-FR1")}`, "Lumière #FR18 parties ensemble63\u00a0%5 V · 3 D5 victoires, 3 défaites"],
      // No icon in any shared match: the initial stands for it.
      ["/summoner/Mid%20Or%20Feed-2468", "MMid Or Feed #24685 parties ensemble40\u00a0%2 V · 3 D2 victoires, 3 défaites"],
    ]);
    expect(src(links[0]?.querySelector("img"))).toContain("/cdn/16.24.1/img/profileicon/4568.png");
    expect(links[1]?.querySelector("img")).not.toBeInTheDocument();
  });

  it("writes the number of matches the teammates were counted on, not the one of the summary", async () => {
    query.mockResolvedValue(
      insights({ playedWithGames: 40, playedWith: [{ puuid: "a", gameName: "Lumière", tagLine: "FR1", profileIconId: 4568, games: 12, wins: 6, winrate: 50 }] }),
    );

    render(await PlayedWithCard(props));

    expect(screen.getByText("Toutes files · 40 matchs")).toBeInTheDocument();
  });

  it("names a teammate the search would refuse, without a link", async () => {
    query.mockResolvedValue(insights({ playedWith: [{ puuid: "a", gameName: "a/b", tagLine: "FR1", profileIconId: null, games: 2, wins: 1, winrate: 50 }] }));

    render(await PlayedWithCard(props));

    expect(screen.getByRole("listitem")).toHaveTextContent("a/b #FR1");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("says when nobody came back", async () => {
    query.mockResolvedValue(insights());

    render(await PlayedWithCard(props));

    expect(screen.getByText(fr.profile.playedWith.empty)).toBeInTheDocument();
  });

  it("says when the teammates could not be read", async () => {
    query.mockResolvedValue("busy");

    render(await PlayedWithCard(props));

    expect(screen.getByText(fr.profile.sectionProblems.busy.title)).toBeInTheDocument();
  });
});
