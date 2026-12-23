import { formatDay, formatDayMonth, formatDayName, formatHour, formatShortDay, formatWeekDay, formatAgo, parisDay } from "@/lib/dates";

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
    expect(formatDayMonth("2026-01-17T23:30:00.000Z")).toBe("18 janvier");
  });

  it("shortens a date and gives the hour on 24 hours", () => {
    expect(formatShortDay("2026-01-11T17:00:00.000Z")).toBe("11 janv.");
    expect(formatHour("2026-07-11T16:05:00.000Z")).toBe("18:05");
  });

  it("answers nothing for an unreadable date", () => {
    expect([formatWeekDay("x"), formatDayMonth("x"), formatShortDay("x"), formatHour("x")]).toEqual(["", "", "", ""]);
  });
});

describe("formatAgo", () => {
  const now = new Date("2026-12-23T12:00:00.000Z");

  it.each([
    ["2026-12-23T11:59:30.000Z", "à l'instant"],
    ["2026-12-23T11:57:00.000Z", "il y a 3 min"],
    ["2026-12-23T11:00:01.000Z", "il y a 59 min"],
    ["2026-12-23T07:00:00.000Z", "il y a 5 h"],
    ["2026-12-22T11:00:00.000Z", "il y a 1 jour"],
    ["2026-12-19T12:00:00.000Z", "il y a 4 jours"],
    ["2026-10-02T12:00:00.000Z", "le 2 octobre 2026"],
  ])("says how long ago %s was", (iso, text) => {
    expect(formatAgo(iso, now)).toBe(text);
  });

  it("takes a date a little ahead of this server's clock for now, and answers nothing for an unreadable one", () => {
    expect(formatAgo("2026-12-23T12:00:03.000Z", now)).toBe("à l'instant");
    expect(formatAgo("x", now)).toBe("");
  });
});

describe("days of the match list", () => {
  it("gives the day a moment falls on in France", () => {
    expect(parisDay("2026-12-23T22:59:59.000Z")).toBe("2026-12-23");
    // Past midnight in Paris, still the day before in UTC.
    expect(parisDay("2026-12-23T23:30:00.000Z")).toBe("2026-12-24");
    expect(parisDay("2026-07-01T21:59:00.000Z")).toBe("2026-07-01");
    expect(parisDay("2026-07-01T22:00:00.000Z")).toBe("2026-07-02");
    expect(parisDay("x")).toBe("");
  });

  it("names today and yesterday, then writes the day", () => {
    // 00:30 on 24 December in Paris.
    const now = new Date("2026-12-23T23:30:00.000Z");

    expect(formatDayName("2026-12-24", now)).toBe("Aujourd'hui");
    expect(formatDayName("2026-12-23", now)).toBe("Hier");
    expect(formatDayName("2026-12-22", now)).toBe("22 décembre");
  });

  it("still knows yesterday on the days the clocks change", () => {
    // 23:30 in Paris on a day of 25 hours: a day earlier by the clock is the same day.
    expect(formatDayName("2026-10-24", new Date("2026-10-25T22:30:00.000Z"))).toBe("Hier");
    // 00:30 in Paris after a day of 23 hours: a day earlier by the clock is two days back.
    const afterSpring = new Date("2027-03-28T22:30:00.000Z");
    expect(formatDayName("2027-03-28", afterSpring)).toBe("Hier");
    expect(formatDayName("2027-03-27", afterSpring)).toBe("27 mars");
  });
});
