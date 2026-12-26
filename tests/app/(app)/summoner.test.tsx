import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProfilePage, { generateMetadata } from "@/app/(app)/summoner/[riotId]/page";
import { search } from "@/features/search/actions";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

jest.mock("next-auth/react", () => ({ signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/lib/session", () => ({ requireUser: jest.fn() }));
jest.mock("@/features/search/actions", () => ({ search: jest.fn() }));
jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));
// An async Server Component: it has its own tests.
jest.mock("@/features/profile/components/profile-header", () => ({
  ProfileHeader: ({ riotId, userId }: { riotId: { gameName: string; tagLine: string }; userId: string }) =>
    jest.requireActual<typeof import("react")>("react").createElement("div", { "data-testid": "header" }, `${riotId.gameName}#${riotId.tagLine} ${userId}`),
  ProfileHeaderSkeleton: () => null,
}));

jest.mock("@/app/(app)/_components/profile-sections", () => ({
  ProfileSections: ({ riotId, userId, queue, tab, matches }: { riotId: { gameName: string; tagLine: string }; userId: string; queue: string; tab: string; matches: number }) =>
    jest.requireActual<typeof import("react")>("react").createElement("div", { "data-testid": "sections" }, `${riotId.gameName}#${riotId.tagLine} ${userId} ${queue} ${tab} ${matches}`),
}));

const user = jest.mocked(requireUser);
const action = jest.mocked(search);
const params = (riotId: string) => ({ params: Promise.resolve({ riotId }) });
const page = (riotId: string, query: Record<string, string | string[]> = {}) => ProfilePage({ ...params(riotId), searchParams: Promise.resolve(query) });
const guest = { userId: "discord:123456789012345678", name: "kazuya", avatarUrl: null, owner: false };

beforeEach(() => {
  user.mockReset().mockResolvedValue(guest);
  action.mockReset().mockResolvedValue({ error: null, value: "" });
});

describe("ProfilePage", () => {
  it("shows the player of the address, read as the signed-in user", async () => {
    render(await page("Mid%20Or%20Feed-FR1"));

    expect(screen.getByTestId("header")).toHaveTextContent("Mid Or Feed#FR1 discord:123456789012345678");
    expect(screen.getByText(fr.app.disclaimer)).toBeInTheDocument();
  });

  it.each([
    [{}, "all"],
    [{ file: "flex" }, "flex"],
    [{ file: "aram" }, "all"],
    [{ file: ["solo", "flex"] }, "all"],
  ])("shows the sections for the queue of the address (%p)", async (query, queue) => {
    render(await page("Kazuya-EUW", query));

    expect(screen.getByTestId("sections")).toHaveTextContent(`Kazuya#EUW discord:123456789012345678 ${queue} matchs 20`);
  });

  it.each([
    [{}, "matchs"],
    [{ onglet: "matchs" }, "matchs"],
    [{ onglet: "champions" }, "champions"],
    [{ onglet: "maitrises" }, "maitrises"],
    [{ onglet: "apercu" }, "matchs"],
    [{ onglet: ["champions", "maitrises"] }, "matchs"],
  ])("opens the tab of the address (%p)", async (query, tab) => {
    render(await page("Kazuya-EUW", { file: "solo", matchs: "30", ...query }));

    expect(screen.getByTestId("sections")).toHaveTextContent(`Kazuya#EUW discord:123456789012345678 solo ${tab} 30`);
  });

  it("draws the logo of the bar as its emblem alone on a phone, the words from 640 px", async () => {
    render(await page("Kazuya-EUW"));

    const home = within(screen.getByRole("banner")).getByRole("link", { name: fr.app.home });
    expect(within(home).getByRole("img", { name: fr.app.name })).toBeInTheDocument();
    expect(within(home).getByText("Finder").parentElement).toHaveClass("max-sm:hidden");
  });

  it("keeps the way home, the search and the sign-out at the top", async () => {
    render(await page("Kazuya-EUW"));
    const bar = within(screen.getByRole("banner"));

    expect(bar.getByRole("link", { name: fr.app.home })).toHaveAttribute("href", "/");
    expect(bar.getByRole("button", { name: fr.auth.signOut })).toBeInTheDocument();
    expect(bar.queryByRole("link", { name: fr.admin.link })).not.toBeInTheDocument();

    await userEvent.type(bar.getByRole("textbox", { name: fr.search.label }), "Jin#TK8{Enter}");
    expect(Object.fromEntries(action.mock.calls[0]?.[1] ?? [])).toEqual({ riotId: "Jin#TK8" });
  });

  it("says what is wrong with a search typed in the bar", async () => {
    action.mockResolvedValue({ error: fr.search.problems.noTag, value: "Jin" });
    render(await page("Kazuya-EUW"));

    await userEvent.type(screen.getByRole("textbox", { name: fr.search.label }), "Jin{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent(fr.search.problems.noTag);
  });

  it("links the owner to the access list", async () => {
    user.mockResolvedValue({ ...guest, owner: true });
    render(await page("Kazuya-EUW"));

    expect(screen.getByRole("link", { name: fr.admin.link })).toHaveAttribute("href", "/admin");
  });

  it.each(["Kazuya", "..%2Fadmin-EUW"])("answers not found for %s", async (slug) => {
    await expect(page(slug)).rejects.toThrow("NOT_FOUND");
  });

  it("renders nothing for someone who may not use the app", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    await expect(page("Kazuya-EUW")).rejects.toThrow("REDIRECT /connexion");
    await expect(generateMetadata(params("Kazuya-EUW"))).rejects.toThrow("REDIRECT /connexion");
  });

  it("names the player in the tab", async () => {
    await expect(generateMetadata(params("Mid%20Or%20Feed-FR1"))).resolves.toEqual({ title: "Mid Or Feed#FR1 · SummonerFinder" });
    await expect(generateMetadata(params("Kazuya"))).resolves.toEqual({});
  });
});
