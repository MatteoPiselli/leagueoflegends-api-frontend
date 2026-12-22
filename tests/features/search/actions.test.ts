import { redirect } from "next/navigation";
import { search } from "@/features/search/actions";
import { rememberSearch } from "@/features/search/recent";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

jest.mock("next/navigation", () => ({
  redirect: jest.fn((path: string) => {
    throw new Error(`REDIRECT ${path}`);
  }),
}));
jest.mock("@/lib/session", () => ({ requireUser: jest.fn() }));
jest.mock("@/features/search/recent", () => ({ rememberSearch: jest.fn() }));

const user = jest.mocked(requireUser);
const remember = jest.mocked(rememberSearch);
const initial = { error: null, value: "" };

const form = (riotId?: string) => {
  const data = new FormData();
  if (riotId !== undefined) data.set("riotId", riotId);
  return data;
};

beforeEach(() => {
  user.mockReset().mockResolvedValue({ userId: "discord:123456789012345678", name: "kazuya", avatarUrl: null, owner: false });
  remember.mockReset();
  jest.mocked(redirect).mockClear();
});

describe("search", () => {
  it("opens the profile and remembers the search", async () => {
    await expect(search(initial, form(" Mid Or Feed#FR1 "))).rejects.toThrow("REDIRECT /summoner/Mid%20Or%20Feed-FR1");

    expect(remember).toHaveBeenCalledWith({ gameName: "Mid Or Feed", tagLine: "FR1" });
  });

  it.each([
    ["Kazuya", fr.search.problems.noTag],
    ["", fr.search.problems.empty],
    ["Kazuya#E", fr.search.problems.tag],
    ["../admin#EUW", fr.search.problems.name],
  ])("says what is wrong with %p and gives the text back", async (typed, error) => {
    await expect(search(initial, form(typed))).resolves.toEqual({ error, value: typed });

    expect(remember).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("copes with a form without the field, and with a very long text", async () => {
    await expect(search(initial, form())).resolves.toEqual({ error: fr.search.problems.empty, value: "" });

    const state = await search(initial, form("x".repeat(5000)));
    expect(state.value).toHaveLength(40);
  });

  it("does nothing for someone who may not use the app", async () => {
    user.mockRejectedValue(new Error("REDIRECT /connexion"));

    await expect(search(initial, form("Kazuya#EUW"))).rejects.toThrow("REDIRECT /connexion");
    expect(remember).not.toHaveBeenCalled();
  });
});
