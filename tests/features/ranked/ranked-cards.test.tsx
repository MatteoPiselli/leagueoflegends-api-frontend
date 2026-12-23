import { render, screen, within } from "@testing-library/react";
import { RankedCards } from "@/features/ranked/components/ranked-cards";
import { getRanked } from "@/features/ranked/queries";
import type { RankedEntry } from "@/features/ranked/types";
import { fr } from "@/lib/i18n/fr";

jest.mock("@/features/ranked/queries", () => ({ getRanked: jest.fn() }));

const query = jest.mocked(getRanked);
const USER = "discord:123456789012345678";
const PUUID = "p".repeat(78);
const diamond: RankedEntry = { tier: "DIAMOND", division: "II", lp: 64, wins: 142, losses: 121 };
const show = async () => render(await RankedCards({ puuid: PUUID, userId: USER }));
const card = (name: string) => within(screen.getByRole("region", { name }));
/** Address of the emblem of a card; the image is decorative, so it has no role to ask for. */
const emblem = (name: string) => decodeURIComponent(screen.getByRole("region", { name }).querySelector("img")?.getAttribute("src") ?? "");

describe("RankedCards", () => {
  it("shows the rank of each queue in French, with the record of the season", async () => {
    query.mockResolvedValue({ solo: diamond, flex: { tier: "PLATINUM", division: "I", lp: 12, wins: 18, losses: 14 } });

    const { container } = await show();

    expect(query).toHaveBeenCalledWith(PUUID, USER);
    const solo = card(fr.profile.ranked.solo);
    expect(solo.getByText("Diamant II · 64 LP")).toBeInTheDocument();
    expect(emblem(fr.profile.ranked.solo)).toContain("/images/diamond.png");
    expect(solo.getByText("142 V · 121 D")).toBeInTheDocument();
    expect(solo.getByText("142 victoires, 121 défaites")).toHaveClass("sr-only");
    expect(solo.getByText(/· 54 %/)).toBeInTheDocument();
    // The bar is as wide as the share of wins.
    expect(container.querySelector(".bg-win")).toHaveStyle({ width: `${(142 / 263) * 100}%` });

    const flex = card(fr.profile.ranked.flex);
    expect(flex.getByText("Platine I · 12 LP")).toBeInTheDocument();
    expect(flex.getByText("18 V · 14 D")).toBeInTheDocument();
    expect(emblem(fr.profile.ranked.flex)).toContain("/images/platinum.png");
  });

  it("writes Master and above without a division", async () => {
    query.mockResolvedValue({ solo: { tier: "GRANDMASTER", division: null, lp: 512, wins: 1, losses: 0 }, flex: null });

    await show();

    expect(card(fr.profile.ranked.solo).getByText("Grand Maître · 512 LP")).toBeInTheDocument();
    expect(emblem(fr.profile.ranked.solo)).toContain("/images/grandmaster.png");
    expect(card(fr.profile.ranked.solo).getByText("1 victoire, 0 défaite")).toBeInTheDocument();
  });

  it("says when the player is not placed in a queue", async () => {
    query.mockResolvedValue({ solo: null, flex: null });

    const { container } = await show();

    expect(card(fr.profile.ranked.solo).getByText(fr.profile.ranked.unranked)).toBeInTheDocument();
    expect(card(fr.profile.ranked.flex).getByText(fr.profile.ranked.unranked)).toBeInTheDocument();
    expect(emblem(fr.profile.ranked.solo)).toContain("/images/unranked.png");
    expect(emblem(fr.profile.ranked.flex)).toContain("/images/unranked.png");
    expect(container.querySelector(".bg-win")).not.toBeInTheDocument();
  });

  it("says in one card that the ranking could not be read", async () => {
    query.mockResolvedValue("busy");

    await show();

    expect(card(fr.profile.ranked.title).getByText(fr.profile.sectionProblems.busy.title)).toBeInTheDocument();
    expect(screen.getAllByRole("region")).toHaveLength(1);
  });
});
