import { formatDay } from "@/lib/dates";

describe("formatDay", () => {
  it("writes the day in French", () => {
    expect(formatDay("2026-12-22T10:00:00.000Z")).toBe("22 décembre 2026");
  });

  it("uses French time, not the server's", () => {
    expect(formatDay("2026-12-31T23:30:00.000Z")).toBe("1 janvier 2027");
  });

  it("gives nothing for a date it cannot read", () => {
    expect(formatDay("soon")).toBe("");
  });
});
