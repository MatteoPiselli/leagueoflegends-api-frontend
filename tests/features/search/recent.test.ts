import { cookies } from "next/headers";
import { addRecent, getRecentSearches, readRecent, rememberSearch } from "@/features/search/recent";

jest.mock("server-only", () => ({}));
jest.mock("next/headers", () => ({ cookies: jest.fn() }));

const id = (gameName: string, tagLine = "EUW") => ({ gameName, tagLine });
const store = { get: jest.fn(), set: jest.fn() };

beforeEach(() => {
  store.get.mockReset();
  store.set.mockReset();
  jest.mocked(cookies).mockResolvedValue(store as never);
});

describe("addRecent", () => {
  it("puts the last search first and keeps five", () => {
    const six = ["a1", "b1", "c1", "d1", "e1"].map((name) => id(name));

    expect(addRecent(six, id("new")).map((riotId) => riotId.gameName)).toEqual(["new", "a1", "b1", "c1", "d1"]);
  });

  it("moves a player searched again to the front, whatever the case", () => {
    expect(addRecent([id("Kazuya"), id("Ahri")], id("ahri", "euw"))).toEqual([id("ahri", "euw"), id("Kazuya")]);
  });
});

describe("readRecent", () => {
  it("reads the list", () => {
    expect(readRecent(JSON.stringify(["Kazuya#EUW", "Mid Or Feed#2468"]))).toEqual([id("Kazuya"), id("Mid Or Feed", "2468")]);
  });

  it.each([undefined, "", "not json", "{}", "42", JSON.stringify([42, null, "<script>", "Kazuya"])])("gives nothing for %p", (value) => {
    expect(readRecent(value)).toEqual([]);
  });

  it("keeps what is valid and no more than five", () => {
    const many = Array.from({ length: 30 }, (_, index) => `Player${index}#EUW`);

    expect(readRecent(JSON.stringify(["<img>", ...many]))).toHaveLength(4);
  });
});

describe("cookie", () => {
  it("reads the searches of this browser", async () => {
    store.get.mockReturnValue({ value: JSON.stringify(["Kazuya#EUW"]) });

    await expect(getRecentSearches()).resolves.toEqual([id("Kazuya")]);
    expect(store.get).toHaveBeenCalledWith("recent-searches");
  });

  it("writes the new list in a cookie the page scripts cannot read", async () => {
    store.get.mockReturnValue({ value: JSON.stringify(["Kazuya#EUW"]) });

    await rememberSearch(id("Ahri"));

    expect(store.set).toHaveBeenCalledWith(
      "recent-searches",
      JSON.stringify(["Ahri#EUW", "Kazuya#EUW"]),
      expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/" }),
    );
  });
});
