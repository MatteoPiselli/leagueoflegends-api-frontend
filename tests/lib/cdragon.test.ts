import { masteryCrestLevel, masteryCrestUrl, rankCrestUrl, rankEmblemUrl } from "@/lib/cdragon";

describe("cdragon", () => {
  it("builds the address of a rank emblem", () => {
    expect(rankEmblemUrl("gold")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/gold.png");
  });

  it("builds the address of the small crest of a tier, and of the one of a player without a rank", () => {
    expect(rankCrestUrl("gold")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/gold.svg");
    expect(rankCrestUrl("grandmaster")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/grandmaster.svg");
    expect(rankCrestUrl("unranked")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/unranked.svg");
  });

  it("picks one of the crests that exist", () => {
    expect([0, 1, 3, 4, 7, 9, 10, 11, 250].map(masteryCrestLevel)).toEqual([0, 0, 0, 4, 7, 9, 10, 10, 10]);
    expect(masteryCrestUrl(42)).toBe("https://raw.communitydragon.org/latest/game/assets/ux/mastery/legendarychampionmastery/masterycrest_level10.png");
  });
});
