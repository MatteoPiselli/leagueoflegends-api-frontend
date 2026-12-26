import { postIconUrl, masteryCrestLevel, masteryCrestUrl, rankCrestUrl, rankEmblemUrl, STAT_ICONS, statIconsUrl } from "@/lib/cdragon";

describe("cdragon", () => {
  it("builds the address of the icon of a post, named as the game names it", () => {
    expect(postIconUrl("TOP")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/svg/position-top.svg");
    expect(postIconUrl("UTILITY")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/svg/position-utility.svg");
  });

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

  it("gives the sheet of the icons of statistics at one patch, not at the latest", () => {
    // Where an icon sits may change with a patch: the cells of `item-stats` go with this one.
    expect(statIconsUrl).toBe("https://raw.communitydragon.org/16.24/game/assets/ux/fonts/texticons.png");
    expect(statIconsUrl).not.toContain("/latest/");
  });

  it("gives the size of the sheet, of one of its cells and of the drawing in a cell", () => {
    // The drawing, 20 px, sits at the top left of its cell of 24 px.
    expect(STAT_ICONS).toEqual({ cell: 24, drawing: 20, width: 256, height: 512 });
    expect(STAT_ICONS.drawing).toBeLessThan(STAT_ICONS.cell);
  });
});
