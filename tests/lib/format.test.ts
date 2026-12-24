import { formatCompact, formatDecimal, formatKilo, formatPercent, winrateOf, formatDuration, formatSigned, formatWhole, kdaInk } from "@/lib/format";

describe("formats", () => {
  it("writes decimals with a comma and one digit", () => {
    expect(formatDecimal(3.84)).toBe("3,8");
    expect(formatDecimal(4)).toBe("4,0");
  });

  it("rounds a percentage and keeps its sign on the same line", () => {
    expect(formatPercent(54.4)).toBe("54\u00a0%");
    expect(formatPercent(0)).toBe("0\u00a0%");
  });

  it.each([
    [950, "950"],
    [1000, "1\u00a0k"],
    [412_345, "412\u00a0k"],
    [999_499, "999\u00a0k"],
    [999_500, "1,0\u00a0M"],
    [1_250_000, "1,3\u00a0M"],
  ])("shortens %d to %s", (value, text) => {
    expect(formatCompact(value)).toBe(text);
  });

  it.each([
    [0, "0"],
    [950, "950"],
    [999, "999"],
    // From a thousand on, always one decimal: two players a few hundred apart still differ.
    [1000, "1,0\u00a0k"],
    [29_412, "29,4\u00a0k"],
    [29_450, "29,5\u00a0k"],
    [62_449, "62,4\u00a0k"],
    [99_960, "100,0\u00a0k"],
  ])("writes the %d of a match as %s", (value, text) => {
    expect(formatKilo(value)).toBe(text);
  });

  it("has no winrate without a game", () => {
    expect(winrateOf(0, 0)).toBeNull();
    expect(winrateOf(142, 121)).toBeCloseTo(53.99, 1);
  });

  it.each([
    [0, "0:00"],
    [59.9, "0:59"],
    [1694, "28:14"],
    [3727, "1:02:07"],
    [-5, "0:00"],
  ])("writes %d seconds as %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });

  it("writes a change with its sign", () => {
    expect(formatSigned(22)).toBe("+22");
    expect(formatSigned(-18)).toBe("\u221218");
    expect(formatSigned(0)).toBe("0");
  });

  it.each([
    [0, "0"],
    [450, "450"],
    [999, "999"],
    [1000, "1 000"],
    [3000, "3 000"],
    [12_480, "12 480"],
    [1_250_000, "1 250 000"],
  ])("writes the whole number %d as %s, thousands apart", (value, text) => {
    // Whatever the space Intl sets between the thousands: one that does not break, thin or not.
    expect(formatWhole(value).replace(/[\u00a0\u202f]/g, " ")).toBe(text);
  });

  it("keeps the thousands of a whole number on one line, and writes no decimal", () => {
    expect(formatWhole(3000)).toMatch(/^3[\u00a0\u202f]000$/);
    expect(formatWhole(2999.6)).toMatch(/^3[\u00a0\u202f]000$/);
    expect(formatWhole(449.4)).toBe("449");
  });
});

describe("kdaInk", () => {
  it.each([
    // Grey under 1.
    [0, "text-ink-muted"],
    [0.5, "text-ink-muted"],
    [0.94, "text-ink-muted"],
    // White from 1 to less than 3.
    [1, "text-ink"],
    [2.5, "text-ink"],
    [2.94, "text-ink"],
    // Blue from 3 to less than 5.
    [3, "text-win"],
    [4.5, "text-win"],
    [4.94, "text-win"],
    // Gold from 5 on.
    [5, "text-gold"],
    [6, "text-gold"],
    [27, "text-gold"],
  ])("colours a KDA of %d with %s", (kda, ink) => {
    expect(kdaInk(kda)).toBe(ink);
  });

  it("colours a game without a death in gold", () => {
    expect(kdaInk(null)).toBe("text-gold");
  });

  it.each([
    // Written "1,0", "3,0" and "5,0": the colour of the figure read.
    [0.96, "text-ink"],
    [0.99, "text-ink"],
    [2.96, "text-win"],
    [2.99, "text-win"],
    [4.96, "text-gold"],
    [4.99, "text-gold"],
    // Written "0,9", "2,9" and "4,9".
    [0.94, "text-ink-muted"],
    [2.94, "text-ink"],
    [4.94, "text-win"],
  ])("goes by the one decimal a KDA of %d is written with: %s", (kda, ink) => {
    expect(kdaInk(kda)).toBe(ink);
  });

  it("gives a ratio the colour of the figure it is written with, all along the scale", () => {
    const band = (value: number) => (value >= 5 ? "text-gold" : value >= 3 ? "text-win" : value >= 1 ? "text-ink" : "text-ink-muted");
    for (let hundredths = 0; hundredths <= 700; hundredths += 1) {
      const kda = hundredths / 100;
      expect([kda, kdaInk(kda)]).toEqual([kda, band(Number(formatDecimal(kda).replace(",", ".")))]);
    }
  });
});
