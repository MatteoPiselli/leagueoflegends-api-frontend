import { fireEvent, render, screen, within } from "@testing-library/react";
import { EsportBlock, EsportSkeleton } from "@/features/esport/components/esport-block";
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
const data = (parts: Partial<EsportData> = {}): EsportData => ({ live: [], upcoming: [], results: [], standings: [], leaguepedia: false, staleSince: null, ...parts });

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
    expect(links.filter((link) => link.hasAttribute("aria-current")).map((link) => link.textContent)).toEqual(["LPL"]);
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

  it("shows a live match with its score and the way to watch it", async () => {
    query.mockResolvedValue(data({ live: [match("l", "2026-01-17T17:00:00.000Z", [team("Rift Wolves", "RWL", 1), team("Nova Blade", "NVB", 0)], { league: "msi" })] }));

    await show("international");

    const banner = screen.getByRole("region", { name: fr.esport.liveLabel });
    expect(banner).toHaveTextContent("En direct · MSI");
    expect(banner).toHaveTextContent("1 – 0");
    expect(banner).toHaveTextContent("BO3");
    const link = within(banner).getByRole("link", { name: fr.esport.watch });
    expect(link).toHaveAttribute("href", "https://lolesports.com");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows a dash for a score the source does not give", async () => {
    query.mockResolvedValue(data({ live: [match("l", "2026-01-17T17:00:00.000Z", [team("Rift Wolves", "RWL"), team("Nova Blade", "NVB")])] }));

    await show();

    const banner = screen.getByRole("region", { name: fr.esport.liveLabel });
    expect(within(banner).getByText("–")).toBeInTheDocument();
    expect(banner).not.toHaveTextContent("0 – 0");
  });

  it("on a phone, shows the short name alone when there is one, else the full name", async () => {
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("G2 Esports", "G2"), team("Karmine Corp", null)])] }));

    await show();

    expect(screen.getByText("G2 Esports")).toHaveClass("max-sm:sr-only");
    expect(screen.getByText("Karmine Corp")).not.toHaveClass("max-sm:sr-only");
  });

  it("shows the logo of a team in place of its short name, and the short name if the logo fails", async () => {
    const logo = "https://static.lolesports.com/teams/g2.png";
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("G2 Esports", "G2", null, null, logo), team("Fnatic", "FNC")])] }));

    const { container } = await show();

    const row = within(screen.getByRole("region", { name: fr.esport.upcoming })).getByRole("listitem");
    const image = container.querySelector("img");
    expect(decodeURIComponent(image?.getAttribute("src") ?? "")).toContain(logo);
    expect(image).toHaveAttribute("alt", "");
    expect(within(row).queryByText("G2")).not.toBeInTheDocument();
    expect(within(row).getByText("FNC")).toBeInTheDocument();

    fireEvent.error(image!);

    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(within(row).getByText("G2")).toBeInTheDocument();
  });

  it("lets the browser ask a logo of Leaguepedia itself, without the image optimizer", async () => {
    const logo = "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images/8/86/Team_Vitalitylogo_square.png/revision/latest/scale-to-width-down/96?cb=1";
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("Team Vitality", "VIT", null, null, logo), team("Fnatic", "FNC")])] }));

    const { container } = await show();

    expect(container.querySelector("img")).toHaveAttribute("src", logo);
  });

  it("dims the logo of the loser, and leaves its short name readable", async () => {
    const logo = "https://static.lolesports.com/teams/now.png";
    query.mockResolvedValue(data({ results: [match("r", "2026-01-11T17:00:00.000Z", [team("Night Owls", "NOW", 1, "loss", logo), team("Nova Blade", "NVB", 2, "win")])] }));

    await show();

    const loser = screen.getByText("Night Owls").parentElement;
    expect(loser).toHaveClass("[&_img]:opacity-60");
    expect(loser).not.toHaveClass("opacity-60");
  });

  it("shows the logos of a live match", async () => {
    const logo = "https://static.lolesports.com/teams/t1.png";
    query.mockResolvedValue(data({ live: [match("l", "2026-01-17T17:00:00.000Z", [team("T1", "T1", 1, null, logo), team("Fnatic", "FNC", 0)])] }));

    await show();

    const banner = screen.getByRole("region", { name: fr.esport.liveLabel });
    expect(decodeURIComponent(banner.querySelector("img")?.getAttribute("src") ?? "")).toContain(logo);
    expect(within(banner).getByText("T1")).toHaveClass("max-sm:sr-only");
  });

  it("on a phone, shows the logo alone, the full name kept for screen readers", async () => {
    const logo = "https://static.lolesports.com/teams/kc.png";
    query.mockResolvedValue(data({ upcoming: [match("a", "2026-01-17T17:00:00.000Z", [team("Karmine Corp", null, null, null, logo), team("Fnatic", "FNC")])] }));

    await show();

    expect(screen.getByText("Karmine Corp")).toHaveClass("max-sm:sr-only");
  });

  it("has no live banner outside a match", async () => {
    query.mockResolvedValue(data({ results: [match("r", "2026-01-11T17:00:00.000Z", [team("A Team", "AAA", 2, "win"), team("B Team", "BBB", 0, "loss")])] }));

    await show();

    expect(screen.queryByRole("region", { name: fr.esport.liveLabel })).not.toBeInTheDocument();
  });

  it("lists the standings with the record of each team, readable aloud", async () => {
    query.mockResolvedValue(
      data({
        standings: [
          {
            league: "lec",
            rows: [
              { rank: 1, name: "Rift Wolves", code: "RWL", image: null, wins: 4, losses: 0 },
              { rank: 2, name: "Karmine Corp", code: null, image: null, wins: 1, losses: 3 },
            ],
          },
        ],
      }),
    );

    await show();

    const rows = within(screen.getByRole("region", { name: "Classement · LEC" })).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("1RWLRift Wolves4 – 04 victoires, 0 défaite");
    // Without a short name from the source, the square shows initials.
    expect(rows[1]).toHaveTextContent("2KCKarmine Corp1 – 31 victoire, 3 défaites");
  });

  it("shows one standings card per international league that has one", async () => {
    const rows = [{ rank: 1, name: "T1", code: "T1", image: null, wins: 3, losses: 0 }];
    query.mockResolvedValue(data({ standings: [{ league: "worlds", rows }, { league: "msi", rows }] }));

    await show("international");

    expect(screen.getByRole("region", { name: "Classement · Worlds" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Classement · MSI" })).toBeInTheDocument();
  });

  it("says so when the league has no match to show", async () => {
    query.mockResolvedValue(data());

    await show("lcp");

    expect(screen.getByText(fr.esport.empty)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: fr.esport.upcoming })).not.toBeInTheDocument();
  });

  it("credits Leaguepedia when the matches come from it", async () => {
    query.mockResolvedValue(data({ leaguepedia: true }));

    await show();

    expect(screen.getByRole("link", { name: fr.esport.leaguepedia })).toHaveAttribute("href", "https://lol.fandom.com/");
  });

  it("has no credit line for the main source", async () => {
    query.mockResolvedValue(data());

    await show();

    expect(screen.queryByText(fr.esport.leaguepedia)).not.toBeInTheDocument();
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
});
