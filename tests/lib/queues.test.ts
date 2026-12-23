import { queueFromParam, queueHref } from "@/lib/queues";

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
