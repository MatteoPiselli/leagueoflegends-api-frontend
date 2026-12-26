import { MATCH_ID, readRanks } from "@/features/matches/types";

const gold = { tier: "GOLD", division: "I" };
const master = { tier: "MASTER", division: "I" };

describe("MATCH_ID", () => {
  it.each(["EUW1_1", "EUW1_7654321098", "EUW1_123456789012345"])("takes the id of an EUW match (%s)", (matchId) => {
    expect(MATCH_ID.test(matchId)).toBe(true);
  });

  it.each([
    "",
    "EUW1_",
    "EUW1",
    "7654321098",
    "euw1_7654321098",
    "NA1_7654321098",
    "EUW1_1234567890123456",
    "EUW1_12a",
    "EUW1_-1",
    " EUW1_1",
    "EUW1_1 ",
    "EUW1_1\n",
    "EUW1_1/ranks",
    "EUW1_1/../../internal",
    "EUW1_1?x=1",
    "../EUW1_1",
  ])("refuses anything else (%p)", (matchId) => {
    expect(MATCH_ID.test(matchId)).toBe(false);
  });
});

describe("readRanks", () => {
  it("reads one rank for each player, in their order", () => {
    expect(readRanks([gold, { tier: "IRON", division: "IV" }, { tier: "DIAMOND", division: "II" }], 3)).toEqual([
      { tier: "GOLD", division: "I" },
      { tier: "IRON", division: "IV" },
      { tier: "DIAMOND", division: "II" },
    ]);
  });

  it("keeps a player without a rank as such, at their place", () => {
    expect(readRanks([null, gold, null], 3)).toEqual([null, { tier: "GOLD", division: "I" }, null]);
    expect(readRanks([null, null], 2)).toEqual([null, null]);
  });

  it("has no division from Master up", () => {
    expect(readRanks([master, { tier: "GRANDMASTER", division: "I" }, { tier: "CHALLENGER", division: "I" }], 3)).toEqual([
      { tier: "MASTER", division: null },
      { tier: "GRANDMASTER", division: null },
      { tier: "CHALLENGER", division: null },
    ]);
  });

  it("reads the rank alone when the backend says more of it", () => {
    expect(readRanks([{ ...gold, lp: 64, wins: 12, queue: "solo" }], 1)).toEqual([{ tier: "GOLD", division: "I" }]);
  });

  it("reads the ten ranks of a whole match", () => {
    const ranks = Array.from({ length: 10 }, (_, index) => (index % 3 === 0 ? null : gold));

    expect(readRanks(ranks, 10)).toEqual(ranks);
  });

  it.each<[string, unknown]>([
    ["nothing", undefined],
    ["null", null],
    ["a single rank", gold],
    ["a word", "GOLD"],
    ["ranks by player, not in a list", { 0: gold, 1: gold, length: 2 }],
  ])("reads no ranks from %s", (_what, value) => {
    expect(readRanks(value, 2)).toBeNull();
  });

  it.each<[string, unknown[], number]>([
    ["one rank short", [gold, gold], 3],
    ["one rank too many", [gold, gold, gold], 2],
    ["no rank for players", [], 10],
    ["ranks for no player", [gold], 0],
  ])("reads no ranks from a list with %s", (_what, value, players) => {
    expect(readRanks(value, players)).toBeNull();
  });

  it.each<[string, unknown]>([
    ["a tier the game does not have", { tier: "WOOD", division: "I" }],
    ["a division the game does not have", { tier: "GOLD", division: "V" }],
    ["a rank without a division", { tier: "GOLD" }],
    ["a rank without a tier", { division: "I" }],
    ["an empty rank", {}],
    ["a rank written as a word", "GOLD I"],
    ["a number", 0],
    ["a yes or a no", false],
    ["a missing entry", undefined],
    ["a list", ["GOLD", "I"]],
  ])("gives up the whole list for %s among good ranks", (_what, wrong) => {
    // Better no rank at all than every rank after it under the wrong player.
    expect(readRanks([gold, wrong, null], 3)).toBeNull();
    expect(readRanks([wrong, gold, gold], 3)).toBeNull();
    expect(readRanks([gold, null, wrong], 3)).toBeNull();
  });

  it("reads an empty list for a match without a player", () => {
    expect(readRanks([], 0)).toEqual([]);
  });
});
