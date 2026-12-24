import { render, screen, within } from "@testing-library/react";
import { PlayedWithCard, PlayedWithSkeleton } from "@/features/insights/components/played-with-card";
import { RolesCard, RolesSkeleton } from "@/features/insights/components/roles-card";
import { SummaryCard, SummarySkeleton } from "@/features/insights/components/summary-card";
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
  summary: { games: 20, wins: 11, losses: 9, winrate: 55, kills: 6.2, deaths: 4.1, assists: 6.5, kda: 3.1, csPerMinute: 7.4, streak: { result: "win", count: 3 } },
  byRole: [],
  playedWith: [],
  ...over,
});
const props = { puuid: PUUID, userId: USER, queue: "all" as const };
const src = (img: Element | null | undefined) => decodeURIComponent(img?.getAttribute("src") ?? "");
const rows = (title: string) => within(screen.getByRole("region", { name: title })).getAllByRole("listitem");

beforeEach(() => query.mockReset());

describe("skeletons of the insights", () => {
  it.each([
    ["the posts", RolesSkeleton, fr.profile.roles.title, "Chargement\u00a0: Performance par rôle", ["h-11", "h-11", "h-11", "h-11", "h-11"]],
    ["the teammates", PlayedWithSkeleton, fr.profile.playedWith.title, "Chargement\u00a0: Joué avec", ["h-11", "h-11", "h-11"]],
    ["the summary", SummarySkeleton, fr.profile.summary.title, "Chargement\u00a0: Résumé", ["h-17"]],
  ] as const)("holds the place of %s under the title of their card, and says that they are loading", (_what, Skeleton, title, spoken, heights) => {
    render(<Skeleton />);

    const card = within(screen.getByRole("region", { name: title }));
    expect(card.getByRole("status").textContent).toBe(spoken);
    const blocks = [...card.getByRole("status").querySelectorAll('[aria-hidden="true"]')];
    expect(blocks.map((block) => heights.find((height) => block.classList.contains(height)))).toEqual(heights);
    // Nothing is asked of the backend to draw it.
    expect(query).not.toHaveBeenCalled();
  });
});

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
    expect(screen.getByText("Toutes files")).toBeInTheDocument();
    expect(rows(fr.profile.roles.title).map((row) => row.textContent)).toEqual([
      "Mid14 matchs57\u00a0%",
      "Top3 matchs67\u00a0%",
      "Support1 match0\u00a0%",
      "Jungle0 match–",
      "ADC0 match–",
    ]);
    // Each post carries the icon of the game, decorative.
    expect(rows(fr.profile.roles.title).map((row) => row.querySelector("img")?.getAttribute("src")?.match(/position-(\w+)\.svg/)?.[1])).toEqual(["middle", "top", "utility", "jungle", "bottom"]);
    expect(rows(fr.profile.roles.title)[0]?.querySelector("img")).toHaveAttribute("alt", "");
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

    expect(screen.getByText("Solo/Duo")).toBeInTheDocument();
    const links = within(screen.getByRole("region", { name: fr.profile.playedWith.title })).getAllByRole("link");
    expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
      [`/summoner/${encodeURIComponent("Lumière-FR1")}`, "Lumière #FR18 matchs ensemble63\u00a0%5 V · 3 D5 victoires, 3 défaites"],
      // No icon in any shared match: the initial stands for it.
      ["/summoner/Mid%20Or%20Feed-2468", "MMid Or Feed #24685 matchs ensemble40\u00a0%2 V · 3 D2 victoires, 3 défaites"],
    ]);
    expect(src(links[0]?.querySelector("img"))).toContain("/cdn/16.24.1/img/profileicon/4568.png");
    expect(links[1]?.querySelector("img")).not.toBeInTheDocument();
  });

  it("names the queue without a count of matches", async () => {
    query.mockResolvedValue(
      insights({ playedWith: [{ puuid: "a", gameName: "Lumière", tagLine: "FR1", profileIconId: 4568, games: 12, wins: 6, winrate: 50 }] }),
    );

    render(await PlayedWithCard(props));

    const card = screen.getByRole("region", { name: fr.profile.playedWith.title });
    expect(within(card).getByText("Toutes files")).toBeInTheDocument();
    expect(within(card).getByText("Toutes files")).toHaveTextContent(/^Toutes files$/);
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

describe("SummaryCard", () => {
  const figures = () => [...screen.getByRole("region", { name: fr.profile.summary.title }).querySelectorAll("dl > div")].map((figure) => figure.textContent);

  it("sums the matches of the queue up in four figures", async () => {
    query.mockResolvedValue(insights({ byRole: [{ role: "MIDDLE", games: 14, winrate: 57.1 }] }));

    render(await SummaryCard({ ...props, queue: "solo" }));

    expect(query).toHaveBeenCalledWith(PUUID, "solo", USER);
    expect(screen.getByText("Solo/Duo")).toBeInTheDocument();
    expect(figures()).toEqual(["Winrate55\u00a0%11 V · 9 D11 victoires, 9 défaites", "KDA moyen3,16,2 / 4,1 / 6,5", "CS / min7,4Mid surtout", "Série en cours3 V3 victoires de suite"]);
    expect(screen.getByText("3 V").parentElement).toHaveClass("text-win");
  });

  it("writes a losing streak in the color of a loss, and a KDA without a death in words", async () => {
    query.mockResolvedValue(insights({ summary: { ...insights().summary, kda: null, deaths: 0, streak: { result: "loss", count: 1 } } }));

    render(await SummaryCard(props));

    expect(figures().slice(1)).toEqual(["KDA moyenParfait6,2 / 0,0 / 6,5", "CS / min7,4", "Série en cours1 D1 défaite"]);
    expect(screen.getByText("1 D").parentElement).toHaveClass("text-loss");
  });

  it.each([
    [{ result: "win", count: 1 }, "1 V1 victoire"],
    [{ result: "win", count: 2 }, "2 V2 victoires de suite"],
    [{ result: "loss", count: 1 }, "1 D1 défaite"],
    [{ result: "loss", count: 4 }, "4 D4 défaites de suite"],
  ] as const)("says a streak of %j in words: a single match is not a streak \"in a row\"", async (streak, written) => {
    query.mockResolvedValue(insights({ summary: { ...insights().summary, streak } }));

    render(await SummaryCard(props));

    expect(figures().at(-1)).toBe(`Série en cours${written}`);
    // The short form for the eye, the words for a screen reader.
    expect(screen.getByText(`${streak.count} ${streak.result === "win" ? "V" : "D"}`)).toHaveAttribute("aria-hidden", "true");
  });

  it("writes a dash for a queue without a streak under way", async () => {
    query.mockResolvedValue(insights({ summary: { ...insights().summary, streak: null } }));

    render(await SummaryCard(props));

    expect(figures().at(-1)).toBe("Série en cours–");
  });

  it.each([
    // Grey under 1, white up to 3, blue up to 5, gold from 5: by the figure as it is written.
    [0, "0,0", "text-ink-muted"],
    [0.9, "0,9", "text-ink-muted"],
    [0.96, "1,0", "text-ink"],
    [1, "1,0", "text-ink"],
    [2.96, "3,0", "text-win"],
    [3, "3,0", "text-win"],
    [4.9, "4,9", "text-win"],
    [4.94, "4,9", "text-win"],
    [4.96, "5,0", "text-gold"],
    [5, "5,0", "text-gold"],
    [8.25, "8,3", "text-gold"],
  ])("colours an average KDA of %d, written %s, with %s", async (kda, written, ink) => {
    query.mockResolvedValue(insights({ summary: { ...insights().summary, kda } }));

    render(await SummaryCard(props));

    const figure = [...screen.getByRole("region", { name: fr.profile.summary.title }).querySelectorAll("dl > div")][1] as HTMLElement;
    const ratio = within(figure).getByText(written);
    expect(ratio.tagName).toBe("SPAN");
    expect(ratio.className).toBe(ink);
    // The ratio alone is wrapped: the label and the average score keep their own ink.
    expect(ratio.textContent).toBe(written);
    expect(figure.textContent).toBe(`KDA moyen${written}6,2 / 4,1 / 6,5`);
  });

  it("colours an average KDA without a death in gold", async () => {
    query.mockResolvedValue(insights({ summary: { ...insights().summary, kda: null, deaths: 0 } }));

    render(await SummaryCard(props));

    expect(screen.getByText(fr.profile.summary.perfectKda)).toHaveClass("text-gold");
    expect(screen.getByText(fr.profile.summary.perfectKda).className).toBe("text-gold");
  });

  it("says when the queue has no recent match", async () => {
    query.mockResolvedValue(insights({ summary: { games: 0, wins: 0, losses: 0, winrate: 0, kills: 0, deaths: 0, assists: 0, kda: null, csPerMinute: 0, streak: null } }));

    render(await SummaryCard({ ...props, queue: "normal" }));

    expect(screen.getByText("Normal")).toBeInTheDocument();
    expect(screen.getByText(fr.profile.summary.empty)).toBeInTheDocument();
  });

  it("says when the summary could not be read", async () => {
    query.mockResolvedValue("unavailable");

    render(await SummaryCard(props));

    expect(screen.getByText(fr.profile.sectionProblems.unavailable.title)).toBeInTheDocument();
  });
});
