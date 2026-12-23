import { matchesFromParam, queueFromParam, queueHref } from "@/lib/queues";

describe("queueFromParam", () => {
  it.each([
    ["solo", "solo"],
    ["flex", "flex"],
    ["normal", "normal"],
    ["all", "all"],
    [undefined, "all"],
    ["SOLO", "all"],
    ["aram", "all"],
    [["solo", "flex"], "all"],
  ])("reads %p as %s", (value, queue) => {
    expect(queueFromParam(value)).toBe(queue);
  });
});

describe("queueHref", () => {
  it("leaves the address bare for all the queues, and names any other", () => {
    expect(queueHref("/summoner/Kazuya-EUW", "all")).toBe("/summoner/Kazuya-EUW");
    expect(queueHref("/summoner/Kazuya-EUW", "flex")).toBe("/summoner/Kazuya-EUW?file=flex");
  });
});

describe("length of the list of matches", () => {
  it.each([
    [undefined, 20],
    ["20", 20],
    ["30", 30],
    ["100", 100],
    // Whole steps only, never less than the default nor more than the most.
    ["35", 30],
    ["10", 20],
    ["0", 20],
    ["250", 100],
    ["9999", 20],
    ["-30", 20],
    ["3e1", 20],
    ["abc", 20],
    [["30", "40"], 20],
  ])("reads %p as %d", (value, matches) => {
    expect(matchesFromParam(value)).toBe(matches);
  });

  it("writes the length in the address only when it is not the default", () => {
    expect(queueHref("/summoner/Kazuya-EUW", "all", 20)).toBe("/summoner/Kazuya-EUW");
    expect(queueHref("/summoner/Kazuya-EUW", "all", 30)).toBe("/summoner/Kazuya-EUW?matchs=30");
    expect(queueHref("/summoner/Kazuya-EUW", "solo", 30)).toBe("/summoner/Kazuya-EUW?file=solo&matchs=30");
  });
});
