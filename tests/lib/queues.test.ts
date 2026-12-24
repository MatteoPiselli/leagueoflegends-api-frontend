import { matchesFromParam, profileHref, queueFromParam, tabFromParam } from "@/lib/queues";

const PATH = "/summoner/Kazuya-EUW";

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

describe("tabFromParam", () => {
  it.each([
    ["matchs", "matchs"],
    ["champions", "champions"],
    ["maitrises", "maitrises"],
    [undefined, "matchs"],
    ["Champions", "matchs"],
    ["maîtrises", "matchs"],
    ["apercu", "matchs"],
    [["champions", "maitrises"], "matchs"],
  ])("reads %p as %s", (value, tab) => {
    expect(tabFromParam(value)).toBe(tab);
  });
});

describe("profileHref", () => {
  it("leaves the address bare for all the queues, and names any other", () => {
    expect(profileHref(PATH, { queue: "all", tab: "matchs" })).toBe(PATH);
    expect(profileHref(PATH, { queue: "flex", tab: "matchs" })).toBe(`${PATH}?file=flex`);
  });

  it("names the tab only when it is not the one of the matches", () => {
    expect(profileHref(PATH, { queue: "all", tab: "champions" })).toBe(`${PATH}?onglet=champions`);
    expect(profileHref(PATH, { queue: "all", tab: "maitrises" })).toBe(`${PATH}?onglet=maitrises`);
  });

  it("carries the queue, the length and the tab together", () => {
    expect(profileHref(PATH, { queue: "solo", tab: "champions", matches: 30 })).toBe(`${PATH}?file=solo&matchs=30&onglet=champions`);
    expect(profileHref(PATH, { queue: "solo", tab: "matchs", matches: 20 })).toBe(`${PATH}?file=solo`);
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
    expect(profileHref(PATH, { queue: "all", tab: "matchs", matches: 20 })).toBe(PATH);
    expect(profileHref(PATH, { queue: "all", tab: "matchs", matches: 30 })).toBe(`${PATH}?matchs=30`);
    expect(profileHref(PATH, { queue: "solo", tab: "matchs", matches: 30 })).toBe(`${PATH}?file=solo&matchs=30`);
  });
});
