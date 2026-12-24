import { render, screen, within } from "@testing-library/react";
import { RankedCards, RankedSkeleton } from "@/features/ranked/components/ranked-cards";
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

beforeEach(() => query.mockReset());

describe("RankedSkeleton", () => {
  it("draws the two cards of the ranking, each under its own title and laid out like the real ones", () => {
    const { container } = render(<RankedSkeleton />);

    expect(screen.getAllByRole("region").map((region) => within(region).getByRole("heading").textContent)).toEqual([fr.profile.ranked.solo, fr.profile.ranked.flex]);
    // The same grid as the cards that come: nothing moves when they arrive.
    expect(container.firstElementChild).toHaveClass("grid", "grid-cols-2", "gap-4", "lg:grid-cols-1");
    for (const name of [fr.profile.ranked.solo, fr.profile.ranked.flex]) {
      const blocks = [...screen.getByRole("region", { name }).querySelectorAll('[aria-hidden="true"]')];
      expect(blocks).toHaveLength(1);
      expect(blocks[0]).toHaveClass("h-14");
    }
  });

  it("says that the ranking is loading, not each of its queues", () => {
    render(<RankedSkeleton />);

    expect(screen.getAllByRole("status").map((status) => status.textContent)).toEqual(["Chargement\u00a0: Classement", "Chargement\u00a0: Classement"]);
    expect(query).not.toHaveBeenCalled();
  });
});

describe("RankedCards", () => {
  it("shows the rank of each queue in French, with the record of the season", async () => {
    query.mockResolvedValue({ solo: diamond, flex: { tier: "PLATINUM", division: "I", lp: 12, wins: 18, losses: 14 } });

    const { container } = await show();

    expect(query).toHaveBeenCalledWith(PUUID, USER);
    const solo = card(fr.profile.ranked.solo);
    expect(solo.getByRole("strong")).toHaveTextContent(/^Diamant II · 64 LP$/);
    expect(emblem(fr.profile.ranked.solo)).toContain("/images/diamond.png");
    expect(solo.getByText("142 V · 121 D")).toBeInTheDocument();
    expect(solo.getByText("142 victoires, 121 défaites")).toHaveClass("sr-only");
    // The share of wins is written; no bar draws it.
    expect(solo.getByText(/· 54 %/)).toBeInTheDocument();
    expect(container.querySelector(".bg-win, .bg-track")).not.toBeInTheDocument();
    expect(container.querySelector("[style*='width']")).not.toBeInTheDocument();

    const flex = card(fr.profile.ranked.flex);
    expect(flex.getByRole("strong")).toHaveTextContent(/^Platine I · 12 LP$/);
    expect(flex.getByText("18 V · 14 D")).toBeInTheDocument();
    expect(emblem(fr.profile.ranked.flex)).toContain("/images/platinum.png");
  });

  it("writes Master and above without a division", async () => {
    query.mockResolvedValue({ solo: { tier: "GRANDMASTER", division: null, lp: 512, wins: 1, losses: 0 }, flex: null });

    await show();

    expect(card(fr.profile.ranked.solo).getByRole("strong")).toHaveTextContent(/^Grand Maître · 512 LP$/);
    expect(emblem(fr.profile.ranked.solo)).toContain("/images/grandmaster.png");
    expect(card(fr.profile.ranked.solo).getByText("1 victoire, 0 défaite")).toBeInTheDocument();
  });

  it("on a phone, puts the two cards side by side, the emblem above the rank and the LP under it", async () => {
    query.mockResolvedValue({ solo: { tier: "GRANDMASTER", division: null, lp: 1234, wins: 1, losses: 0 }, flex: diamond });

    const { container } = await show();

    expect(container.firstElementChild).toHaveClass("grid", "grid-cols-2", "lg:grid-cols-1");
    for (const name of [fr.profile.ranked.solo, fr.profile.ranked.flex]) {
      const rank = card(name).getByRole("strong");
      // The rank and the LP are two lines there, without the dot that joins them on a wide screen.
      expect(rank).toHaveClass("max-sm:flex", "max-sm:flex-col");
      expect([...rank.children].map((part) => [part.textContent, part.className])).toEqual([
        [name === fr.profile.ranked.solo ? "Grand Maître" : "Diamant II", ""],
        [" · ", "max-sm:hidden"],
        [name === fr.profile.ranked.solo ? "1234 LP" : "64 LP", ""],
      ]);
      expect(rank.closest(".max-sm\\:flex-col.items-center")).toContainElement(screen.getByRole("region", { name }).querySelector("img"));
    }
    // Side by side, the two cards space their title and their content the same way.
    const gaps = [fr.profile.ranked.solo, fr.profile.ranked.flex].map((name) => screen.getByRole("region", { name }).className.match(/\bgap-\S+/g));
    expect(gaps).toEqual([["gap-3"], ["gap-3"]]);
  });

  it("writes the record of a queue without a share of wins before its first game", async () => {
    query.mockResolvedValue({ solo: { tier: "IRON", division: "IV", lp: 0, wins: 0, losses: 0 }, flex: null });

    await show();

    expect(card(fr.profile.ranked.solo).getByText("0 V · 0 D").parentElement?.textContent).toBe("0 V · 0 D0 victoire, 0 défaite");
    expect(screen.getByRole("region", { name: fr.profile.ranked.solo }).textContent).not.toMatch(/%|NaN/);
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
