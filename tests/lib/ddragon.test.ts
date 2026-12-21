import {
  FALLBACK_VERSION,
  championSquareUrl,
  getChampionsByKey,
  getGameVersion,
  itemUrl,
  patchLabel,
  profileIconUrl,
} from "@/lib/ddragon";

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("getGameVersion", () => {
  it("returns the latest version", async () => {
    fetchMock.mockResolvedValue(json(["16.25.1", "16.24.1"]));

    await expect(getGameVersion()).resolves.toBe("16.25.1");
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://ddragon.leagueoflegends.com/api/versions.json");
  });

  it.each([
    ["an error status", () => Promise.resolve(json([], 503))],
    ["an empty list", () => Promise.resolve(json([]))],
    ["something that is not a version", () => Promise.resolve(json(["../../evil"]))],
    ["a network failure", () => Promise.reject(new Error("offline"))],
  ])("falls back to the known version on %s", async (_label, answer) => {
    fetchMock.mockImplementation(answer);

    await expect(getGameVersion()).resolves.toBe(FALLBACK_VERSION);
  });
});

describe("patchLabel", () => {
  it("keeps the first two numbers", () => {
    expect(patchLabel("16.24.1")).toBe("16.24");
  });
});

describe("getChampionsByKey", () => {
  it("indexes champions by their numeric key, with French names", async () => {
    fetchMock.mockResolvedValue(
      json({
        data: {
          MonkeyKing: { key: "62", id: "MonkeyKing", name: "Wukong" },
          Aatrox: { key: "266", id: "Aatrox", name: "Aatrox" },
          Broken: { key: "abc", id: "Broken", name: "Broken" },
        },
      }),
    );

    const champions = await getChampionsByKey("16.24.1");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://ddragon.leagueoflegends.com/cdn/16.24.1/data/fr_FR/champion.json");
    expect(champions.get(62)).toEqual({ id: "MonkeyKing", name: "Wukong" });
    expect(champions.size).toBe(2);
  });

  it("returns an empty map when Data Dragon fails", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(getChampionsByKey("16.24.1")).resolves.toEqual(new Map());
  });
});

describe("image URLs", () => {
  it("builds profile icon, champion and item URLs", () => {
    expect(profileIconUrl("16.24.1", 4568)).toBe("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/profileicon/4568.png");
    expect(championSquareUrl("16.24.1", "MonkeyKing")).toBe(
      "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/champion/MonkeyKing.png",
    );
    expect(itemUrl("16.24.1", 3157)).toBe("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/item/3157.png");
  });

  it("has no image for an empty item slot", () => {
    expect(itemUrl("16.24.1", 0)).toBeNull();
  });
});
