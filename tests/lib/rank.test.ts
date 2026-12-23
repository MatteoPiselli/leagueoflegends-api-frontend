import { TIERS, rankName, readRank } from "@/lib/rank";

describe("readRank", () => {
  it("reads a tier and a division as Riot writes them", () => {
    expect(readRank("GOLD", "I")).toEqual({ tier: "GOLD", division: "I" });
    expect(readRank("IRON", "IV")).toEqual({ tier: "IRON", division: "IV" });
    expect(readRank("EMERALD", "III")).toEqual({ tier: "EMERALD", division: "III" });
  });

  it.each(["MASTER", "GRANDMASTER", "CHALLENGER"])("has no division to show for %s, whatever Riot sends with it", (tier) => {
    expect(readRank(tier, "I")).toEqual({ tier, division: null });
    expect(readRank(tier, "IV")).toEqual({ tier, division: null });
  });

  it("keeps the division of every tier under Master", () => {
    expect(TIERS.map((tier) => readRank(tier, "II")?.division)).toEqual(["II", "II", "II", "II", "II", "II", "II", null, null, null]);
  });

  it.each<[string, unknown, unknown]>([
    ["a tier the game does not have", "WOOD", "I"],
    ["a tier in lowercase", "gold", "I"],
    ["a division the game does not have", "GOLD", "V"],
    ["a division as a number", "GOLD", 1],
    ["no division", "GOLD", undefined],
    ["an empty division", "GOLD", null],
    ["no tier", undefined, "I"],
    ["an empty tier", null, "I"],
    ["a tier that is not a word", { tier: "GOLD" }, "I"],
    ["nothing at all", undefined, undefined],
  ])("reads nothing from %s", (_what, tier, division) => {
    expect(readRank(tier, division)).toBeNull();
  });
});

describe("rankName", () => {
  it("writes the tier in French, followed by its division", () => {
    expect(rankName({ tier: "GOLD", division: "I" })).toBe("Or I");
    expect(rankName({ tier: "DIAMOND", division: "II" })).toBe("Diamant II");
    expect(rankName({ tier: "IRON", division: "IV" })).toBe("Fer IV");
    expect(rankName({ tier: "EMERALD", division: "III" })).toBe("Émeraude III");
  });

  it("writes the tier alone from Master up", () => {
    expect(rankName({ tier: "MASTER", division: null })).toBe("Maître");
    expect(rankName({ tier: "GRANDMASTER", division: null })).toBe("Grand Maître");
    expect(rankName({ tier: "CHALLENGER", division: null })).toBe("Challenger");
  });

  it("has a name for every tier", () => {
    expect(TIERS.map((tier) => rankName({ tier, division: null }))).toEqual(["Fer", "Bronze", "Argent", "Or", "Platine", "Émeraude", "Diamant", "Maître", "Grand Maître", "Challenger"]);
  });
});
