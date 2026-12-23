import { formatCompact, formatDecimal, formatPercent, winrateOf } from "@/lib/format";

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

  it("has no winrate without a game", () => {
    expect(winrateOf(0, 0)).toBeNull();
    expect(winrateOf(142, 121)).toBeCloseTo(53.99, 1);
  });
});
