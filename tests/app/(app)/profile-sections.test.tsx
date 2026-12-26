import { render, screen, within } from "@testing-library/react";
import { ProfileSections } from "@/app/(app)/_components/profile-sections";
import { getInsights } from "@/features/insights/queries";
import { getSummoner } from "@/features/profile/queries";
import { fr } from "@/lib/i18n/fr";
import { received } from "../../helpers/card-stub";

// The cards are async Server Components with tests of their own: here, which ones are drawn and with what.
const stub = (name: string) => jest.requireActual<typeof import("../../helpers/card-stub")>("../../helpers/card-stub").cardStub(name);
jest.mock("@/features/profile/queries", () => ({ getSummoner: jest.fn() }));
jest.mock("@/features/insights/queries", () => ({ getInsights: jest.fn() }));
jest.mock("@/features/ranked/components/ranked-cards", () => ({ RankedCards: (props: Record<string, unknown>) => stub("ranked")(props), RankedSkeleton: () => null }));
jest.mock("@/features/masteries/components/masteries-card", () => ({ MasteriesCard: (props: Record<string, unknown>) => stub("masteries")(props), MasteriesSkeleton: () => null }));
jest.mock("@/features/champion-stats/components/champions-card", () => ({ ChampionsCard: (props: Record<string, unknown>) => stub("champions")(props), ChampionsSkeleton: () => null }));
jest.mock("@/features/insights/components/roles-card", () => ({ RolesCard: (props: Record<string, unknown>) => stub("roles")(props), RolesSkeleton: () => null }));
jest.mock("@/features/insights/components/summary-card", () => ({ SummaryCard: (props: Record<string, unknown>) => stub("summary")(props), SummarySkeleton: () => null }));
jest.mock("@/features/matches/components/match-list", () => ({ MatchList: (props: Record<string, unknown>) => stub("matches")(props), MatchListSkeleton: () => null }));
jest.mock("@/features/insights/components/played-with-card", () => ({ PlayedWithCard: (props: Record<string, unknown>) => stub("mates")(props), PlayedWithSkeleton: () => null }));

const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
const asked = { gameName: "mid or feed", tagLine: "fr1" };
const summoner = { puuid: PUUID, gameName: "Mid Or Feed", tagLine: "FR1", profileIconId: 1, summonerLevel: 30, updatedAt: "2026-12-23T11:57:00.000Z" };
const insightsRead = Promise.resolve("unavailable" as const);
const insights = jest.mocked(getInsights);

type Tab = "matchs" | "champions" | "maitrises";
const show = async (queue: "all" | "solo" | "flex" | "normal", matches = 20, tab: Tab = "matchs") => render(await ProfileSections({ riotId: asked, userId: USER, queue, tab, matches }));
const PATH = "/summoner/Mid%20Or%20Feed-FR1";
const linksOf = (label: string) => within(screen.getByRole("navigation", { name: label })).getAllByRole("link");
/** The cards a phone shows: those no hidden panel holds. */
const onPhone = () => [...document.querySelectorAll("[data-testid]")].filter((element) => !element.closest(".max-lg\\:hidden")).map((element) => element.getAttribute("data-testid"));
const card = (name: string) => JSON.parse(screen.getByTestId(name).textContent ?? "") as unknown;

beforeEach(() => {
  jest.mocked(getSummoner).mockReset().mockResolvedValue(summoner);
  insights.mockReset().mockReturnValue(insightsRead);
});

describe("ProfileSections", () => {
  it("draws the cards of the player in the order of a phone, read by PUUID for the chosen queue", async () => {
    const { container } = await show("flex");

    expect(getSummoner).toHaveBeenCalledWith("mid or feed", "fr1", USER);
    expect([...container.querySelectorAll("[data-testid]")].map((element) => element.getAttribute("data-testid"))).toEqual(["ranked", "summary", "matches", "champions", "roles", "mates", "masteries"]);
    expect(card("ranked")).toEqual({ puuid: PUUID, userId: USER });
    expect(card("masteries")).toEqual({ puuid: PUUID, userId: USER });
    expect(card("champions")).toEqual({ puuid: PUUID, userId: USER, queue: "flex", after: {} });
    expect(card("roles")).toEqual({ puuid: PUUID, userId: USER, queue: "flex" });
    expect(card("mates")).toEqual({ puuid: PUUID, userId: USER, queue: "flex" });
    expect(card("summary")).toEqual({ puuid: PUUID, userId: USER, queue: "flex" });
    expect(card("matches")).toEqual({ puuid: PUUID, userId: USER, queue: "flex", tab: "matchs", count: 20, path: PATH, after: {} });
  });

  it("writes the ranking, the queues and the tabs before the panels, in one copy for the two layouts", async () => {
    await show("flex");

    const ranked = screen.getByTestId("ranked");
    const [picker, ...otherPickers] = screen.getAllByRole("navigation", { name: fr.profile.queues.label }) as [HTMLElement, ...HTMLElement[]];
    const tabs = screen.getByRole("navigation", { name: fr.profile.tabs.label });
    expect(otherPickers).toHaveLength(0);
    const inOrder = [ranked, picker, tabs, screen.getByTestId("summary"), screen.getByTestId("matches"), screen.getByTestId("champions")];
    inOrder.slice(1).forEach((element, index) => expect((inOrder[index] as HTMLElement).compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy());
  });

  it("keeps the layout of a wide screen: two columns from 1024 px, the summary above the queues, no tabs", async () => {
    const { container } = await show("flex");

    expect(container.firstElementChild).toHaveClass("flex", "flex-col", "lg:grid", "lg:grid-cols-[320px_minmax(0,1fr)]");
    expect(container.firstElementChild).not.toHaveClass("flex-wrap");
    // The two columns are boxes on a wide screen only: on a phone their content follows the page.
    const right = screen.getByTestId("matches").parentElement?.parentElement;
    const left = screen.getByRole("complementary");
    for (const column of [right, left]) expect(column).toHaveClass("max-lg:contents", "flex-col", "gap-4");
    expect(right).toHaveClass("lg:col-start-2", "lg:row-span-2");
    expect(left).toHaveClass("lg:col-start-1", "lg:row-start-2");
    expect(within(left).getAllByTestId(/./).map((element) => element.getAttribute("data-testid"))).toEqual(["champions", "roles", "mates", "masteries"]);
    expect(screen.getByTestId("ranked").parentElement).toHaveClass("lg:col-start-1", "lg:row-start-1");
    expect(screen.getByTestId("summary").parentElement).toHaveClass("lg:order-first");
    expect(screen.getByRole("navigation", { name: fr.profile.tabs.label })).toHaveClass("lg:hidden");
  });

  it.each<[Tab, string[]]>([
    ["matchs", ["ranked", "summary", "matches"]],
    ["champions", ["ranked", "champions", "roles", "mates"]],
    ["maitrises", ["ranked", "masteries"]],
  ])("on a phone, shows the panel of the tab %s alone, the others drawn but hidden", async (tab, shown) => {
    await show("flex", 20, tab);

    expect(onPhone()).toEqual(shown);
    // Every card is in the page whatever the tab: a wide screen shows them all.
    expect(document.querySelectorAll("[data-testid]")).toHaveLength(7);
    expect(document.querySelectorAll(".max-lg\\:hidden")).toHaveLength(tab === "matchs" ? 2 : 3);
  });

  it("offers the three tabs, the open one marked, each keeping the queue and the length of the list", async () => {
    await show("flex", 40, "champions");

    expect(linksOf(fr.profile.tabs.label).map((link) => [link.textContent, link.getAttribute("href"), link.getAttribute("aria-current")])).toEqual([
      ["Matchs", `${PATH}?file=flex&matchs=40`, null],
      ["Champions", `${PATH}?file=flex&matchs=40&onglet=champions`, "page"],
      ["Maîtrises", `${PATH}?file=flex&matchs=40&onglet=maitrises`, null],
    ]);
    for (const link of linksOf(fr.profile.tabs.label)) expect(link).toHaveClass("h-11");
    expect(screen.getByRole("navigation", { name: fr.profile.tabs.label }).firstElementChild).toHaveClass("grid", "grid-cols-3");
  });

  it("opens the matches by default, and leaves them out of the address", async () => {
    await show("all");

    expect(linksOf(fr.profile.tabs.label).map((link) => [link.getAttribute("href"), link.getAttribute("aria-current")])).toEqual([
      [PATH, "page"],
      [`${PATH}?onglet=champions`, null],
      [`${PATH}?onglet=maitrises`, null],
    ]);
  });

  it("keeps the open tab in the links of the queues and in the longer list of matches", async () => {
    await show("flex", 40, "maitrises");

    expect(linksOf(fr.profile.queues.label).map((link) => link.getAttribute("href"))).toEqual([
      `${PATH}?onglet=maitrises`,
      `${PATH}?file=solo&onglet=maitrises`,
      `${PATH}?file=flex&onglet=maitrises`,
      `${PATH}?file=normal&onglet=maitrises`,
    ]);
    expect(card("matches")).toMatchObject({ tab: "maitrises", count: 40 });
  });

  it("keeps the queues on one line that scrolls sideways on a phone", async () => {
    await show("all");

    const picker = screen.getByRole("navigation", { name: fr.profile.queues.label });
    expect(picker.firstElementChild).toHaveClass("flex", "max-sm:overflow-x-auto", "max-sm:-mx-4", "scrollbar-none", "sm:flex-wrap");
    expect(picker.firstElementChild).not.toHaveClass("flex-wrap");
  });

  it("offers the four queues, on the address Riot spells", async () => {
    await show("flex");

    const links = within(screen.getByRole("navigation", { name: fr.profile.queues.label })).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href"), link.getAttribute("aria-current")])).toEqual([
      ["Toutes", "/summoner/Mid%20Or%20Feed-FR1", null],
      ["Solo/Duo", "/summoner/Mid%20Or%20Feed-FR1?file=solo", null],
      ["Flex", "/summoner/Mid%20Or%20Feed-FR1?file=flex", "true"],
      ["Normal", "/summoner/Mid%20Or%20Feed-FR1?file=normal", null],
    ]);
  });

  it("asks every card for all the queues when all are chosen", async () => {
    await show("all");

    expect(card("champions")).toMatchObject({ queue: "all" });
    expect(card("roles")).toEqual({ puuid: PUUID, userId: USER, queue: "all" });
  });

  it("has the champions and the matches wait for the read of the same matches the other cards make", async () => {
    await show("all");

    expect(insights).toHaveBeenCalledTimes(1);
    expect(insights).toHaveBeenCalledWith(PUUID, "all", USER);
    expect(received.champions?.after).toBe(insightsRead);
    expect(received.matches?.after).toBe(insightsRead);
  });

  it("lists as many matches as the address asks for, the queues starting again from the default", async () => {
    await show("flex", 40);

    expect(card("matches")).toMatchObject({ queue: "flex", count: 40 });
    const links = within(screen.getByRole("navigation", { name: fr.profile.queues.label })).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).not.toContainEqual(expect.stringContaining("matchs"));
  });

  it("draws nothing for a player who could not be read", async () => {
    jest.mocked(getSummoner).mockResolvedValue("notFound");

    const { container } = await show("all");

    expect(container).toBeEmptyDOMElement();
    expect(insights).not.toHaveBeenCalled();
  });
});
