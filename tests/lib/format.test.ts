import { formatCompact, formatDecimal, formatKilo, formatPercent, winrateOf, formatDuration, formatSigned } from "@/lib/format";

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
});
