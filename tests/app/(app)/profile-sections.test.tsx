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

const show = async (queue: "all" | "solo" | "flex" | "normal", matches = 20, openMatch: string | null = null) =>
  render(await ProfileSections({ riotId: asked, userId: USER, queue, matches, openMatch }));
const card = (name: string) => JSON.parse(screen.getByTestId(name).textContent ?? "") as unknown;

beforeEach(() => {
  jest.mocked(getSummoner).mockReset().mockResolvedValue(summoner);
  insights.mockReset().mockReturnValue(insightsRead);
});

describe("ProfileSections", () => {
  it("draws the cards of the player in the order of the mockup, read by PUUID for the chosen queue", async () => {
    const { container } = await show("flex");

    expect(getSummoner).toHaveBeenCalledWith("mid or feed", "fr1", USER);
    expect([...container.querySelectorAll("[data-testid]")].map((element) => element.getAttribute("data-testid"))).toEqual(["ranked", "champions", "roles", "mates", "masteries", "summary", "matches"]);
    expect(card("ranked")).toEqual({ puuid: PUUID, userId: USER });
    expect(card("masteries")).toEqual({ puuid: PUUID, userId: USER });
    expect(card("champions")).toEqual({ puuid: PUUID, userId: USER, queue: "flex", after: {} });
    expect(card("roles")).toEqual({ puuid: PUUID, userId: USER, queue: "flex" });
    expect(card("mates")).toEqual({ puuid: PUUID, userId: USER, queue: "flex" });
    expect(card("summary")).toEqual({ puuid: PUUID, userId: USER, queue: "flex" });
    expect(card("matches")).toEqual({ puuid: PUUID, userId: USER, queue: "flex", count: 20, path: "/summoner/Mid%20Or%20Feed-FR1", open: null, after: {} });
  });

  it("puts the choice of the queue between the summary and the matches", async () => {
    await show("flex");

    const picker = screen.getByRole("navigation", { name: fr.profile.queues.label });
    expect(screen.getByTestId("summary").compareDocumentPosition(picker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(picker.compareDocumentPosition(screen.getByTestId("matches")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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

  it("hands the match of a link to the list of matches, and to no other card", async () => {
    const { container } = await show("solo", 30, "EUW1_7654321");

    expect(card("matches")).toMatchObject({ queue: "solo", count: 30, open: "EUW1_7654321" });
    expect([...container.querySelectorAll("[data-testid]")].filter((element) => element.textContent?.includes("EUW1_7654321")).map((element) => element.getAttribute("data-testid"))).toEqual(["matches"]);
    // The choice of the queue leaves the match of the link behind.
    const links = within(screen.getByRole("navigation", { name: fr.profile.queues.label })).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).not.toContainEqual(expect.stringContaining("match="));
  });

  it("draws nothing for a player who could not be read", async () => {
    jest.mocked(getSummoner).mockResolvedValue("notFound");

    const { container } = await show("all");

    expect(container).toBeEmptyDOMElement();
    expect(insights).not.toHaveBeenCalled();
  });
});
