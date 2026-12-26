import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomePage from "@/app/(app)/page";
import { search } from "@/features/search/actions";
import { getRecentSearches } from "@/features/search/recent";
import { getGameVersion } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

jest.mock("next-auth/react", () => ({ signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/lib/session", () => ({ requireUser: jest.fn() }));
jest.mock("@/features/search/recent", () => ({ getRecentSearches: jest.fn() }));
jest.mock("@/features/search/actions", () => ({ search: jest.fn() }));
jest.mock("@/lib/ddragon", () => ({
  ...jest.requireActual<typeof import("@/lib/ddragon")>("@/lib/ddragon"),
  getGameVersion: jest.fn(),
}));

jest.mock("@/features/esport/components/esport-block", () => ({
  EsportBlock: ({ league, userId }: { league: string | null; userId: string }) =>
    jest.requireActual<typeof import("react")>("react").createElement("div", { "data-testid": "esport" }, `${league} ${userId}`),
  EsportSkeleton: () => null,
}));

const home = (query: Record<string, string | string[]> = {}) => HomePage({ searchParams: Promise.resolve(query) });
const user = jest.mocked(requireUser);
const recent = jest.mocked(getRecentSearches);
const action = jest.mocked(search);
const guest = { userId: "discord:123456789012345678", name: "kazuya", avatarUrl: null, owner: false };

beforeEach(() => {
  user.mockReset().mockResolvedValue(guest);
  recent.mockReset().mockResolvedValue([]);
  action.mockReset().mockResolvedValue({ error: null, value: "" });
  jest.mocked(getGameVersion).mockResolvedValue("16.24.1");
});

describe("HomePage", () => {
  it("shows what the app does as the main heading", async () => {
    render(await home());

    expect(screen.getByRole("heading", { level: 1, name: fr.home.title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: fr.auth.signOut })).toBeInTheDocument();
    expect(screen.getByText(fr.app.disclaimer)).toBeInTheDocument();
  });

  it("searches the Riot ID that was typed", async () => {
    render(await home());

    await userEvent.type(screen.getByRole("textbox", { name: fr.search.label }), "Kazuya#EUW");
    await userEvent.click(screen.getByRole("button", { name: "Rechercher" }));

    expect(Object.fromEntries(action.mock.calls[0]?.[1] ?? [])).toEqual({ riotId: "Kazuya#EUW" });
  });

  it("says what is wrong, tied to the field, and keeps what was typed", async () => {
    action.mockResolvedValue({ error: fr.search.problems.noTag, value: "Kazuya" });
    render(await home());

    await userEvent.type(screen.getByRole("textbox", { name: fr.search.label }), "Kazuya");
    await userEvent.click(screen.getByRole("button", { name: "Rechercher" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(fr.search.problems.noTag);
    const field = screen.getByRole("textbox", { name: fr.search.label });
    expect(field).toHaveValue("Kazuya");
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription(fr.search.problems.noTag);
  });

  it("keeps the keyboard in the field after a refused search", async () => {
    action.mockResolvedValue({ error: fr.search.problems.noTag, value: "Kazuya" });
    render(await home());

    await userEvent.type(screen.getByRole("textbox", { name: fr.search.label }), "Kazuya{Enter}");

    await screen.findByRole("alert");
    expect(screen.getByRole("textbox", { name: fr.search.label })).toHaveFocus();
    expect(screen.getByRole("textbox", { name: fr.search.label })).toHaveValue("Kazuya");
  });

  it("puts the search inside the main content, as a search landmark", async () => {
    render(await home());

    const field = screen.getByRole("textbox", { name: fr.search.label });
    expect(screen.getByRole("main")).toContainElement(field);
    expect(screen.getByRole("search")).toContainElement(field);
    expect(screen.getByRole("search").tagName).toBe("FORM");
    expect(screen.getByRole("search")).toContainElement(screen.getByRole("button", { name: fr.search.submit }));
  });

  it("rings the whole field, not the bare input, when the keyboard is in it", async () => {
    render(await home());

    const field = screen.getByRole("textbox", { name: fr.search.label });
    expect(field).toHaveClass("outline-none");
    expect(field.closest("label")).toHaveClass("focus-within:outline-2", "focus-within:outline-offset-2", "focus-within:outline-ink");
  });

  it("puts the actions of the account in a header, outside the main content", async () => {
    user.mockResolvedValue({ ...guest, owner: true });
    render(await home());

    const header = screen.getByRole("banner");
    expect(within(header).getByRole("link", { name: fr.admin.link })).toBeInTheDocument();
    expect(within(header).getByRole("button", { name: fr.auth.signOut })).toBeInTheDocument();
    expect(screen.getByRole("main")).not.toContainElement(header);
    expect(within(screen.getByRole("main")).queryByRole("button", { name: fr.auth.signOut })).not.toBeInTheDocument();
    // Before the main content, as it is on screen: the keyboard reaches it first.
    expect(header.compareDocumentPosition(screen.getByRole("main")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("hands the league of the address to the esport block", async () => {
    render(await home({ ligue: "lck" }));

    expect(screen.getByTestId("esport")).toHaveTextContent(`lck ${guest.userId}`);
  });

  it("lets the esport block choose when the address names no league, or an unknown one", async () => {
    render(await home({ ligue: "lfl" }));

    expect(screen.getByTestId("esport")).toHaveTextContent(`null ${guest.userId}`);
  });

  it("links the last searches to their profile", async () => {
    recent.mockResolvedValue([
      { gameName: "Kazuya", tagLine: "EUW" },
      { gameName: "Mid Or Feed", tagLine: "2468" },
    ]);
    render(await home());

    const list = screen.getByRole("navigation", { name: "Recherches récentes" });
    expect(within(list).getByRole("link", { name: "Kazuya#EUW" })).toHaveAttribute("href", "/summoner/Kazuya-EUW");
    expect(within(list).getByRole("link", { name: "Mid Or Feed#2468" })).toHaveAttribute("href", "/summoner/Mid%20Or%20Feed-2468");
    // 44 px tall at every width, in the colours of the theme.
    for (const link of within(list).getAllByRole("link")) {
      expect(link).toHaveClass("h-11", "border-line-strong", "bg-raised");
      expect(link.className).not.toMatch(/white|sm:h-/);
    }
  });

  it("shows no list before the first search", async () => {
    render(await home());

    expect(screen.queryByRole("navigation", { name: "Recherches récentes" })).not.toBeInTheDocument();
  });

  it("links to the patch notes of the current patch, in a new tab", async () => {
    render(await home());

    const link = screen.getByRole("link", { name: /Patch 16\.24 · lire les notes du patch/ });
    expect(link).toHaveAttribute("href", "https://www.leagueoflegends.com/fr-fr/news/tags/patch-notes/");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    // 44 px for a finger.
    expect(link).toHaveClass("min-h-11", "inline-flex");
  });

  it("offers the access page to the owner only", async () => {
    const { unmount } = render(await home());
    expect(screen.queryByRole("link", { name: fr.admin.link })).not.toBeInTheDocument();
    unmount();

    user.mockResolvedValue({ ...guest, owner: true });
    render(await home());
    expect(screen.getByRole("link", { name: fr.admin.link })).toHaveAttribute("href", "/admin");
  });

  it("renders nothing for someone who may not use the app", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    await expect(home()).rejects.toThrow("REDIRECT /connexion");
    expect(recent).not.toHaveBeenCalled();
  });
});
