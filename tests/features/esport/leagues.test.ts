import { leagueFromParam, leagueHref, LEAGUES_OF } from "@/features/esport/leagues";

describe("leagueFromParam", () => {
  it("reads a league of the picker", () => {
    expect(leagueFromParam("lfl")).toBe("lfl");
    expect(leagueFromParam("international")).toBe("international");
  });

  it.each([undefined, "", "lpl", "LEC", "worlds", ["lec", "lfl"]])("answers null for %p", (value) => {
    expect(leagueFromParam(value)).toBeNull();
  });
});

describe("leagueHref", () => {
  it("keeps the plain home address for the league shown first", () => {
    expect(leagueHref("lec")).toBe("/");
    expect(leagueHref("lcp")).toBe("/?ligue=lcp");
  });
});

it("gathers Worlds, MSI and First Stand under International", () => {
  expect(LEAGUES_OF.international).toEqual(["worlds", "msi", "first_stand"]);
});
