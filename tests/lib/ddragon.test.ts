import {
  FALLBACK_VERSION,
  championSquareUrl,
  getChampionsByKey,
  getGameVersion,
  getItems,
  getRunes,
  getSummonerSpells,
  itemUrl,
  patchLabel,
  profileIconUrl,
  runeUrl,
  spellUrl,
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

  it.each([
    ["an error status", json({ data: { Aatrox: { key: "266", id: "Aatrox", name: "Aatrox" } } }, 503)],
    ["an answer that is not JSON", new Response("<html>", { status: 200 })],
    ["an answer without champions", json(null)],
    ["an answer without data", json({ type: "champion" })],
    ["data that is not a set of champions", json({ data: "x" })],
  ])("returns an empty map on %s", async (_label, answer) => {
    fetchMock.mockResolvedValue(answer);

    await expect(getChampionsByKey("16.24.1")).resolves.toEqual(new Map());
  });
});

describe("entries that are not shaped as expected", () => {
  it("skips a champion that is not one, and keeps the others", async () => {
    fetchMock.mockResolvedValue(json({ data: { Broken: null, Text: "x", List: [], Empty: { key: "1", id: "", name: "" }, Aatrox: { key: "266", id: "Aatrox", name: "Aatrox" } } }));

    await expect(getChampionsByKey("16.24.1")).resolves.toEqual(new Map([[266, { id: "Aatrox", name: "Aatrox" }]]));
  });

  it("skips a spell that is not one, and keeps the others", async () => {
    const dot = { key: "14", name: "Embrasement", image: { full: "SummonerDot.png" } };
    fetchMock.mockResolvedValue(json({ data: { Broken: null, Text: "x", NoImage: { key: "4", name: "Saut éclair", image: null }, WrongImage: { key: "4", name: "Saut éclair", image: { full: 4 } }, SummonerDot: dot } }));

    await expect(getSummonerSpells("16.24.1")).resolves.toEqual(new Map([[14, { name: "Embrasement", image: "SummonerDot.png" }]]));
  });

  it.each([
    ["no data", { type: "summoner" }],
    ["data that is a list", { data: [] }],
    ["data that is nothing", { data: null }],
  ])("has no spell for a file with %s", async (_label, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    await expect(getSummonerSpells("16.24.1")).resolves.toEqual(new Map());
  });

  it("skips what is not a tree, a row or a rune, and keeps the rest", async () => {
    const tree = (id: number, slots: unknown) => ({ id, name: `Arbre ${id}`, icon: `perk-images/Styles/${id}.png`, slots });
    const rune = { id: 8112, name: "Électrocution", icon: "perk-images/Styles/Domination/Electrocute/Electrocute.png" };
    fetchMock.mockResolvedValue(
      json([
        null,
        "x",
        tree(1, undefined),
        tree(2, null),
        tree(3, "x"),
        tree(4, []),
        tree(5, [null]),
        tree(6, [{}]),
        tree(7, [{ runes: null }]),
        tree(8, [{ runes: [null, "x", 8112, rune] }]),
      ]),
    );

    const runes = await getRunes("16.24.1");

    expect([...runes.keys()]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 8112]);
    expect(runes.get(8112)).toEqual({ name: "Électrocution", image: rune.icon });
  });
});

describe("getSummonerSpells", () => {
  it("indexes the spells by their numeric key, with French names and the file of their image", async () => {
    fetchMock.mockResolvedValue(
      json({
        data: {
          SummonerFlash: { key: "4", id: "SummonerFlash", name: "Saut éclair", image: { full: "SummonerFlash.png" } },
          SummonerDot: { key: "14", id: "SummonerDot", name: "Embrasement", image: { full: "SummonerDot.png" } },
          Summoner_UltBookPlaceholder: { key: "54", name: "Emplacement", image: { full: "Summoner_UltBookPlaceholder.png" } },
        },
      }),
    );

    const spells = await getSummonerSpells("16.24.1");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://ddragon.leagueoflegends.com/cdn/16.24.1/data/fr_FR/summoner.json");
    expect([...spells]).toEqual([
      [4, { name: "Saut éclair", image: "SummonerFlash.png" }],
      [14, { name: "Embrasement", image: "SummonerDot.png" }],
      [54, { name: "Emplacement", image: "Summoner_UltBookPlaceholder.png" }],
    ]);
  });

  it.each([
    ["a key that is not a number", { key: "abc", name: "Saut éclair", image: { full: "SummonerFlash.png" } }],
    ["no name", { key: "4", image: { full: "SummonerFlash.png" } }],
    ["no image", { key: "4", name: "Saut éclair" }],
    // The file name goes into an image address.
    ["an image in another folder", { key: "4", name: "Saut éclair", image: { full: "../../evil.png" } }],
    ["an image on another site", { key: "4", name: "Saut éclair", image: { full: "https://evil.test/x.png" } }],
    ["an image with a query", { key: "4", name: "Saut éclair", image: { full: "SummonerFlash.png?x=1" } }],
    ["an image that is not a PNG", { key: "4", name: "Saut éclair", image: { full: "SummonerFlash.svg" } }],
  ])("leaves out a spell with %s", async (_label, spell) => {
    fetchMock.mockResolvedValue(json({ data: { Wrong: spell, SummonerDot: { key: "14", name: "Embrasement", image: { full: "SummonerDot.png" } } } }));

    await expect(getSummonerSpells("16.24.1")).resolves.toEqual(new Map([[14, { name: "Embrasement", image: "SummonerDot.png" }]]));
  });

  it.each([
    ["a network failure", () => Promise.reject(new Error("offline"))],
    ["an error status", () => Promise.resolve(json({}, 404))],
    ["an answer without spells", () => Promise.resolve(json([]))],
  ])("returns an empty map on %s", async (_label, answer) => {
    fetchMock.mockImplementation(answer);

    await expect(getSummonerSpells("16.24.1")).resolves.toEqual(new Map());
  });
});

describe("getRunes", () => {
  const domination = {
    id: 8100,
    key: "Domination",
    name: "Domination",
    icon: "perk-images/Styles/7200_Domination.png",
    slots: [
      {
        runes: [
          { id: 8112, name: "Électrocution", icon: "perk-images/Styles/Domination/Electrocute/Electrocute.png" },
          { id: 8128, name: "Moisson noire", icon: "perk-images/Styles/Domination/DarkHarvest/DarkHarvest.png" },
        ],
      },
      { runes: [{ id: 8126, name: "Coup bas", icon: "perk-images/Styles/Domination/CheapShot/CheapShot.png" }] },
    ],
  };

  it("indexes the trees and their keystones by id, leaving the lesser runes out", async () => {
    fetchMock.mockResolvedValue(json([domination, { id: 8200, name: "Sorcellerie", icon: "perk-images/Styles/7202_Sorcery.png" }]));

    const runes = await getRunes("16.24.1");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://ddragon.leagueoflegends.com/cdn/16.24.1/data/fr_FR/runesReforged.json");
    expect([...runes]).toEqual([
      [8100, { name: "Domination", image: "perk-images/Styles/7200_Domination.png" }],
      [8112, { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" }],
      [8128, { name: "Moisson noire", image: "perk-images/Styles/Domination/DarkHarvest/DarkHarvest.png" }],
      // A tree without rows still names the second tree of a player.
      [8200, { name: "Sorcellerie", image: "perk-images/Styles/7202_Sorcery.png" }],
    ]);
  });

  it.each([
    ["in a folder above", "perk-images/../../evil.png"],
    ["outside the folder of the runes", "img/Styles/7200_Domination.png"],
    ["on another site", "https://evil.test/perk-images/x.png"],
    ["with a query", "perk-images/Styles/7200_Domination.png?x=1"],
    ["that is not a PNG", "perk-images/Styles/7200_Domination.svg"],
    ["without a file", "perk-images/.png"],
  ])("leaves out a tree whose image is %s, and keeps its keystones", async (_label, icon) => {
    fetchMock.mockResolvedValue(json([{ ...domination, icon }]));

    await expect(getRunes("16.24.1")).resolves.toEqual(
      new Map([
        [8112, { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" }],
        [8128, { name: "Moisson noire", image: "perk-images/Styles/Domination/DarkHarvest/DarkHarvest.png" }],
      ]),
    );
  });

  it("leaves out a keystone it cannot draw or name", async () => {
    const runes = [
      { id: 8112, name: "Électrocution", icon: "perk-images/../Electrocute.png" },
      { id: "8128", name: "Moisson noire", icon: "perk-images/Styles/Domination/DarkHarvest/DarkHarvest.png" },
      { id: 9923, icon: "perk-images/Styles/Domination/HailOfBlades/HailOfBlades.png" },
    ];
    fetchMock.mockResolvedValue(json([{ ...domination, slots: [{ runes }] }]));

    await expect(getRunes("16.24.1")).resolves.toEqual(new Map([[8100, { name: "Domination", image: "perk-images/Styles/7200_Domination.png" }]]));
  });

  it.each([
    ["a network failure", () => Promise.reject(new Error("offline"))],
    ["an error status", () => Promise.resolve(json([domination], 500))],
    ["an answer that is not a list of trees", () => Promise.resolve(json({ data: {} }))],
  ])("returns an empty map on %s", async (_label, answer) => {
    fetchMock.mockImplementation(answer);

    await expect(getRunes("16.24.1")).resolves.toEqual(new Map());
  });
});

describe("getItems", () => {
  const edge = {
    name: "Lame du crépuscule de Draktharr",
    description: "<mainText><stats><attention>+55</attention> dégâts d'attaque</stats><br><br><passive>Galvanisation</passive></mainText>",
    gold: { base: 850, purchasable: true, total: 3000, sell: 2100 },
  };
  const edgeItem = {
    name: "Lame du crépuscule de Draktharr",
    gold: 3000,
    text: [
      [
        { text: "+55", tone: "strong" },
        { text: " dégâts d'attaque", tone: "plain" },
      ],
      [{ text: "Galvanisation", tone: "title" }],
    ],
  };

  it("indexes the items by the key of their entry, with French name, full price and text read", async () => {
    fetchMock.mockResolvedValue(
      json({
        type: "item",
        data: {
          "6691": edge,
          "1001": { name: "Bottes", description: "<mainText><stats><attention>+25</attention> vitesse de déplacement</stats></mainText>", gold: { base: 300, total: 300 } },
        },
      }),
    );

    const items = await getItems("16.24.1");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://ddragon.leagueoflegends.com/cdn/16.24.1/data/fr_FR/item.json");
    expect(items.size).toBe(2);
    expect(items.get(6691)).toEqual(edgeItem);
    expect(items.get(1001)).toEqual({
      name: "Bottes",
      gold: 300,
      text: [
        [
          { text: "+25", tone: "strong" },
          { text: " vitesse de déplacement", tone: "plain" },
        ],
      ],
    });
  });

  it.each([
    ["no price", undefined],
    ["a price that is nothing", null],
    ["a price that is a number, not a table", 3000],
    ["a price without a total", { base: 850 }],
    ["a total that is text", { total: "3000" }],
    ["a total under zero", { total: -50 }],
    ["a total that is not whole", { total: 2999.5 }],
    ["a free item", { total: 0 }],
  ])("gives a price of 0 to an item with %s", async (_label, gold) => {
    fetchMock.mockResolvedValue(json({ data: { "3363": { name: "Altération longue-vue", description: "", gold } } }));

    await expect(getItems("16.24.1")).resolves.toEqual(new Map([[3363, { name: "Altération longue-vue", gold: 0, text: [] }]]));
  });

  it.each([
    ["no description", undefined],
    ["a description that is nothing", null],
    ["a description that is not text", { text: "<attention>+55</attention>" }],
    ["an empty description", ""],
    ["a description of tags alone", "<mainText><stats></stats><br><br></mainText>"],
  ])("gives no text to an item with %s", async (_label, description) => {
    fetchMock.mockResolvedValue(json({ data: { "6691": { ...edge, description } } }));

    await expect(getItems("16.24.1")).resolves.toEqual(new Map([[6691, { ...edgeItem, text: [] }]]));
  });

  it("gives the markup of a description as text, never as it came", async () => {
    fetchMock.mockResolvedValue(json({ data: { "6691": { ...edge, description: "<script>alert(1)</script><img src=x onerror=alert(2)>Bonjour" } } }));

    const text = (await getItems("16.24.1")).get(6691)?.text ?? [];

    expect(text.flat().map((segment) => segment.text).join("")).toBe("alert(1)Bonjour");
  });

  it.each([
    ["a key that is not a number", "abc"],
    ["a key of zero, the empty slot", "0"],
    ["a key under zero", "-3089"],
    ["a key that is not whole", "3089.5"],
    ["an empty key", ""],
    // Numbers to JavaScript, but not the id of an item: digits only.
    ["a key with an exponent", "1e3"],
    ["a key in hexadecimal", "0x10"],
    ["a key with spaces around it", " 3089 "],
    ["a key with a sign", "+3089"],
  ])("leaves out an entry with %s", async (_label, key) => {
    fetchMock.mockResolvedValue(json({ data: { [key]: edge, "6691": edge } }));

    await expect(getItems("16.24.1")).resolves.toEqual(new Map([[6691, edgeItem]]));
  });

  it.each([
    ["tags and a subtitle after a line break", "<rarityLegendary>Feu à volonté</rarityLegendary><br><subtitleLeft><silver>500 argent</silver></subtitleLeft>", "Feu à volonté"],
    ["tags around it only", "<rarityMythic>Fléau de liche</rarityMythic>", "Fléau de liche"],
    ["pieces of several tones", "Lame <attention>du</attention> roi", "Lame du roi"],
    ["an entity", "Cœur &amp; âme", "Cœur & âme"],
    ["spaces around it", "  Bottes  ", "Bottes"],
    ["an empty first line", "<br>Bottes<br>de vitesse", "Bottes"],
  ])("keeps of a name with %s the text of its first line", async (_label, name, read) => {
    fetchMock.mockResolvedValue(json({ data: { "6691": { ...edge, name } } }));

    await expect(getItems("16.24.1")).resolves.toEqual(new Map([[6691, { ...edgeItem, name: read }]]));
  });

  it.each([
    ["tags alone", "<rarityLegendary></rarityLegendary><br>"],
    ["spaces alone", "   "],
    ["a template left unfilled", "{{ item_name }}"],
    ["a tag that would run something", "<img src=x onerror=alert(1)>"],
  ])("leaves out an entry whose name is %s, and keeps the others", async (_label, name) => {
    fetchMock.mockResolvedValue(json({ data: { "3089": { ...edge, name }, "6691": edge } }));

    await expect(getItems("16.24.1")).resolves.toEqual(new Map([[6691, edgeItem]]));
  });

  it("skips an entry that is not an item or has no name, and keeps the others", async () => {
    fetchMock.mockResolvedValue(
      json({
        data: {
          "1": null,
          "2": "x",
          "3": [],
          "4": 4,
          "5": { description: edge.description, gold: edge.gold },
          "6": { ...edge, name: "" },
          "7": { ...edge, name: 7 },
          "6691": edge,
        },
      }),
    );

    await expect(getItems("16.24.1")).resolves.toEqual(new Map([[6691, edgeItem]]));
  });

  it.each([
    ["a network failure", () => Promise.reject(new Error("offline"))],
    ["an error status", () => Promise.resolve(json({ data: { "6691": edge } }, 503))],
    ["an answer that is not JSON", () => Promise.resolve(new Response("<html>", { status: 200 }))],
    ["an answer that is nothing", () => Promise.resolve(json(null))],
    ["an answer without data", () => Promise.resolve(json({ type: "item" }))],
    ["data that is a list", () => Promise.resolve(json({ data: [] }))],
    ["data that is text", () => Promise.resolve(json({ data: "x" }))],
  ])("returns an empty map on %s", async (_label, answer) => {
    fetchMock.mockImplementation(answer);

    await expect(getItems("16.24.1")).resolves.toEqual(new Map());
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

  it("builds spell URLs for a version, and rune URLs that have none", () => {
    expect(spellUrl("16.24.1", "SummonerFlash.png")).toBe("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/spell/SummonerFlash.png");
    expect(runeUrl("perk-images/Styles/Domination/Electrocute/Electrocute.png")).toBe(
      "https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/Domination/Electrocute/Electrocute.png",
    );
  });

  it("has no image for an empty item slot", () => {
    expect(itemUrl("16.24.1", 0)).toBeNull();
  });
});
