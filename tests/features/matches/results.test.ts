import { RESULTS, resultOf } from "@/features/matches/results";

describe("resultOf", () => {
  it("draws a win and a loss each in its own words and colours", () => {
    expect(resultOf({ remake: false, win: true })).toEqual({ label: "Victoire", row: "bg-win-surface", ink: "text-win" });
    expect(resultOf({ remake: false, win: false })).toEqual({ label: "Défaite", row: "bg-loss-surface", ink: "text-loss" });
  });

  it.each([true, false])("gives a remake to nobody, whoever won it (win: %p)", (win) => {
    expect(resultOf({ remake: true, win })).toBe(RESULTS.remake);
    expect(RESULTS.remake).toEqual({ label: "Partie annulée", row: "bg-surface", ink: "text-ink-secondary" });
  });
});
