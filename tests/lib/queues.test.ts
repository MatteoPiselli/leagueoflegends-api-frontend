import { MATCH_PARAM, matchFromParam, matchHref, matchesFromParam, queueFromParam, queueHref } from "@/lib/queues";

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

describe("match of a link", () => {
  it.each(["EUW1_1", "EUW1_7654321", "EUW1_123456789012345"])("reads %s as the match to open", (value) => {
    expect(matchFromParam(value)).toBe(value);
  });

  it.each([
    [undefined],
    [""],
    // No number, or one longer than the backend takes.
    ["EUW1_"],
    ["EUW1_1234567890123456"],
    // Another server, another spelling.
    ["NA1_7654321"],
    ["euw1_7654321"],
    ["EUW1-7654321"],
    ["7654321"],
    // Nothing around the id, which goes into the address of a backend route.
    ["EUW1_76a"],
    ["EUW1_7654321/.."],
    [" EUW1_7654321"],
    ["EUW1_7654321\n"],
    ["EUW1_1.5"],
    [["EUW1_1", "EUW1_2"]],
    [["EUW1_1"]],
  ])("opens no match for %p", (value) => {
    expect(matchFromParam(value)).toBeNull();
  });

  it("links to the profile with the match open, under a parameter the page reads back", () => {
    const href = matchHref("/summoner/Mid%20Or%20Feed-FR1", "EUW1_7654321");

    expect(href).toBe("/summoner/Mid%20Or%20Feed-FR1?match=EUW1_7654321");
    expect(matchFromParam(new URL(href, "http://localhost").searchParams.get(MATCH_PARAM) ?? undefined)).toBe("EUW1_7654321");
  });
});
