import { fireEvent, render, screen, within } from "@testing-library/react";
import { EsportBlock, EsportSkeleton } from "@/features/esport/components/esport-block";
import { LEAGUE_ICONS } from "@/features/esport/leagues";
import { getEsport } from "@/features/esport/queries";
import type { EsportData, Match, Team } from "@/features/esport/types";
import { fr } from "@/lib/i18n/fr";

jest.mock("@/features/esport/queries", () => ({ getEsport: jest.fn() }));

const query = jest.mocked(getEsport);
const USER = "discord:123456789012345678";

const team = (name: string, code: string | null, gameWins: number | null = null, outcome: Team["outcome"] = null, image: string | null = null): Team => ({
  name,
  code,
  image,
  gameWins,
  outcome,
});
const match = (id: string, startTime: string, teams: [Team, Team], extra: Partial<Match> = {}): Match => ({ id, league: "lec", startTime, bestOf: 3, teams, ...extra });
const data = (parts: Partial<EsportData> = {}): EsportData => ({ upcoming: [], results: [], staleSince: null, ...parts });

const show = async (league: Parameters<typeof EsportBlock>[0]["league"] = null) => render(await EsportBlock({ league, userId: USER }));

beforeEach(() => query.mockReset());

describe("EsportBlock", () => {
  it("is left out when nothing answers and no league was picked", async () => {
    query.mockResolvedValue(null);

    const { container } = await show();

    expect(container).toBeEmptyDOMElement();
    expect(query).toHaveBeenCalledWith("lec", USER);
  });

  it("keeps the picker and says so when the picked league does not answer", async () => {
    query.mockResolvedValue(null);

    await show("lck");

    expect(screen.getByText(fr.esport.unavailable)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "LCK" })).toHaveAttribute("aria-current", "true");
  });

  it("offers the six leagues, the current one marked, each with its own address", async () => {
    query.mockResolvedValue(data());

    await show("lpl");

    const picker = screen.getByRole("navigation", { name: fr.esport.pickerLabel });
    const links = within(picker).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["LEC", "/"],
      ["LCS", "/?ligue=lcs"],
      ["LCK", "/?ligue=lck"],
      ["LPL", "/?ligue=lpl"],
      ["LCP", "/?ligue=lcp"],
      ["International", "/?ligue=international"],
    ]);
    // One line that scrolls sideways on a phone, several lines from 640 px.
    expect(picker.firstElementChild).toHaveClass("flex", "max-sm:overflow-x-auto", "scrollbar-none", "sm:flex-wrap");
    expect(picker.firstElementChild).not.toHaveClass("flex-wrap");
    expect(links.filter((link) => link.hasAttribute("aria-current")).map((link) => link.textContent)).toEqual(["LPL"]);
  });

  it("puts the emblem of each league before its name, and a globe for the international events", async () => {
    query.mockResolvedValue(data());

    await show();

    // Decorative, and asked from Leaguepedia by the browser itself.
    for (const league of ["lec", "lcs", "lck", "lpl", "lcp"] as const) {
      const icon = screen.getByRole("link", { name: fr.esport.leagues[league] }).querySelector("img");
      expect(icon).toHaveAttribute("src", LEAGUE_ICONS[league]);
      expect(icon).toHaveAttribute("alt", "");
    }
    expect(new Set(Object.values(LEAGUE_ICONS)).size).toBe(5);
    const globe = screen.getByRole("link", { name: fr.esport.leagues.international }).querySelector("svg");
    expect(globe).toHaveAttribute("aria-hidden", "true");
  });

  it("leaves the name alone when the emblem of a league does not load", async () => {
    query.mockResolvedValue(data());
    await show();
    const lck = screen.getByRole("link", { name: "LCK" });

    fireEvent.error(lck.querySelector("img")!);

    expect(lck.querySelector("img")).not.toBeInTheDocument();
    expect(lck).toHaveTextContent("LCK");
  });

  it("is titled by its subject alone", async () => {
    query.mockResolvedValue(data());
    await show();

    expect(screen.getByRole("heading", { level: 2, name: "Esport" })).toBeInTheDocument();
  });

  it("groups the upcoming matches by day, in French time", async () => {
    query.mockResolvedValue(
      data({
        upcoming: [
          match("a", "2026-01-17T17:00:00.000Z", [team("Iron Crows", "ICR"), team("Solar Kings", "SLK")]),
          match("b", "2026-01-17T20:00:00.000Z", [team("Blue Harbor", "BHB"), team("Night Owls", "NOW")]),
          // 23:30 UTC is already Sunday the 18th, 00:30, in Paris.
          match("c", "2026-01-17T23:30:00.000Z", [team("Nova Blade", "NVB"), team("Iron Crows", "ICR")], { bestOf: 5 }),
        ],
      }),
    );

    await show();

    const card = screen.getByRole("region", { name: fr.esport.upcoming });
    expect(within(card).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual(["Samedi 17 janvier", "Dimanche 18 janvier"]);
    const rows = within(card).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("18:00");
    expect(rows[0]).toHaveTextContent("Iron Crows");
    expect(rows[0]).toHaveTextContent("BO3");
    expect(rows[0]).toHaveTextContent("Solar Kings");
    expect(rows[2]).toHaveTextContent("00:30");
    expect(rows[2]).toHaveTextContent("BO5");
  });

  it("shows the score of each result and dims the loser", async () => {
    query.mockResolvedValue(
      data({ results: [match("r", "2026-01-11T17:00:00.000Z", [team("Night Owls", "NOW", 1, "loss"), team("Nova Blade", "NVB", 2, "win")])] }),
    );

    await show();

    const row = within(screen.getByRole("region", { name: fr.esport.results })).getByRole("listitem");
    expect(row).toHaveTextContent("11 janv.");
    expect(row).toHaveTextContent("1 – 2");
    expect(within(row).getByText("Night Owls").parentElement).toHaveClass("text-ink-muted");
    expect(within(row).getByText("Nova Blade").parentElement).not.toHaveClass("text-ink-muted");
  });

  it("on a phone, shows the short name alone when there is one, else the full name", async () => {
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("G2 Esports", "G2"), team("Karmine Corp", null)])] }));

    await show();

    expect(screen.getByText("G2 Esports")).toHaveClass("max-sm:sr-only");
    expect(screen.getByText("Karmine Corp")).not.toHaveClass("max-sm:sr-only");
  });

  it("makes a short name of its own for a team that has none, from its initials or its first letters", async () => {
    query.mockResolvedValue(
      data({
        upcoming: [
          match("a", "2026-01-17T17:00:00.000Z", [team("Karmine Corp", null), team("Fnatic", null)]),
          match("b", "2026-01-17T20:00:00.000Z", [team("Team BDS Academy Rising", null), team("G2 Esports", "G2NORD")]),
        ],
      }),
    );

    await show();

    const tiles = within(screen.getByRole("region", { name: fr.esport.upcoming }))
      .getAllByRole("listitem")
      .map((row) => [...row.querySelectorAll(".bg-line-strong")].map((tile) => tile.textContent));
    // Three letters at most of its own making; four of a short name that is given.
    expect(tiles).toEqual([
      ["KC", "FNA"],
      ["TBA", "G2NO"],
    ]);
  });

  it("writes no format between the teams of a match whose format is not known", async () => {
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("Iron Crows", "ICR"), team("Solar Kings", "SLK")], { bestOf: null })] }));

    await show();

    const row = within(screen.getByRole("region", { name: fr.esport.upcoming })).getByRole("listitem");
    expect(row.textContent).toBe("18:00ICRIron CrowsSLKSolar Kings");
  });

  it("shows the logo of a team in place of its short name, and the short name if the logo fails", async () => {
    const logo = "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/G2.png/revision/latest/scale-to-width-down/96?cb=1";
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("G2 Esports", "G2", null, null, logo), team("Fnatic", "FNC")])] }));

    await show();

    const row = within(screen.getByRole("region", { name: fr.esport.upcoming })).getByRole("listitem");
    const image = row.querySelector("img");
    // The browser asks Leaguepedia itself, without the image optimizer.
    expect(image).toHaveAttribute("src", logo);
    expect(image).toHaveAttribute("alt", "");
    // A logo stands bare; only a short name gets a tile behind it.
    expect(image?.parentElement).not.toHaveClass("bg-line-strong");
    expect(within(row).queryByText("G2")).not.toBeInTheDocument();
    expect(within(row).getByText("FNC")).toHaveClass("bg-line-strong");

    fireEvent.error(image!);

    expect(row.querySelector("img")).not.toBeInTheDocument();
    expect(within(row).getByText("G2")).toBeInTheDocument();
  });

  it("dims the logo of the loser, and leaves its short name readable", async () => {
    const logo = "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/NOW.png/revision/latest/scale-to-width-down/96";
    query.mockResolvedValue(data({ results: [match("r", "2026-01-11T17:00:00.000Z", [team("Night Owls", "NOW", 1, "loss", logo), team("Nova Blade", "NVB", 2, "win")])] }));

    await show();

    const loser = screen.getByText("Night Owls").parentElement;
    expect(loser).toHaveClass("[&_img]:opacity-60");
    expect(loser).not.toHaveClass("opacity-60");
  });

  it("on a phone, shows the logo alone, the full name kept for screen readers", async () => {
    const logo = "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/KC.png/revision/latest/scale-to-width-down/96";
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("Karmine Corp", null, null, null, logo), team("Fnatic", "FNC")])] }));

    await show();

    expect(screen.getByText("Karmine Corp")).toHaveClass("max-sm:sr-only");
  });

  it("shows a dash for a score the source does not give", async () => {
    query.mockResolvedValue(data({ results: [match("r", "2026-01-11T17:00:00.000Z", [team("Rift Wolves", "RWL", null, "win"), team("Nova Blade", "NVB", null, "loss")])] }));

    await show();

    const row = within(screen.getByRole("region", { name: fr.esport.results })).getByRole("listitem");
    expect(within(row).getByText("–")).toBeInTheDocument();
  });

  it("shows both cards when the league has matches to come and results", async () => {
    query.mockResolvedValue(
      data({
        upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("Iron Crows", "ICR"), team("Solar Kings", "SLK")])],
        results: [match("r", "2026-01-11T17:00:00.000Z", [team("A Team", "AAA", 2, "win"), team("B Team", "BBB", 0, "loss")])],
      }),
    );

    await show();

    expect(screen.getByRole("region", { name: fr.esport.upcoming })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: fr.esport.results })).toBeInTheDocument();
    expect(screen.queryByText(fr.esport.empty)).not.toBeInTheDocument();
  });

  it("credits Leaguepedia, even without a match", async () => {
    query.mockResolvedValue(data());

    await show();

    expect(screen.getByRole("link", { name: fr.esport.leaguepedia })).toHaveAttribute("href", "https://lol.fandom.com/");
  });

  it("says so when the league has no match to show", async () => {
    query.mockResolvedValue(data());

    await show("lcp");

    expect(screen.getByText(fr.esport.empty)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: fr.esport.upcoming })).not.toBeInTheDocument();
  });

  it("gives the date of the data when the source stopped answering", async () => {
    query.mockResolvedValue(data({ staleSince: "2026-06-10T15:00:00.000Z" }));

    await show();

    expect(screen.getByText("La source ne répond plus : données du 10 juin à 17:00.")).toBeInTheDocument();
  });
});

describe("EsportSkeleton", () => {
  it("already shows the picker on the league being loaded", () => {
    render(<EsportSkeleton league="lcs" />);

    expect(screen.getByRole("link", { name: "LCS" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("status")).toHaveTextContent(fr.esport.loading);
  });

  it("shows the picker on the league shown first when none was picked", () => {
    render(<EsportSkeleton league={null} />);

    expect(screen.getAllByRole("link").filter((link) => link.hasAttribute("aria-current")).map((link) => link.textContent)).toEqual(["LEC"]);
  });
});
