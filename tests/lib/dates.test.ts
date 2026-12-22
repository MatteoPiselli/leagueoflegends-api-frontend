import { formatDay, formatHour, formatShortDay, formatWeekDay } from "@/lib/dates";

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

describe("match dates", () => {
  it("names the day in full, in French time", () => {
    expect(formatWeekDay("2026-01-17T17:00:00.000Z")).toBe("Samedi 17 janvier");
    expect(formatWeekDay("2026-01-17T23:30:00.000Z")).toBe("Dimanche 18 janvier");
  });

  it("shortens a date and gives the hour on 24 hours", () => {
    expect(formatShortDay("2026-01-11T17:00:00.000Z")).toBe("11 janv.");
    expect(formatHour("2026-07-11T16:05:00.000Z")).toBe("18:05");
  });

  it("answers nothing for an unreadable date", () => {
    expect([formatWeekDay("x"), formatShortDay("x"), formatHour("x")]).toEqual(["", "", ""]);
  });
});
