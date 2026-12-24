import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import { readMatchRanks } from "@/features/matches/actions";
import { MatchDetailView } from "@/features/matches/components/match-detail";
import { MatchDisclosure } from "@/features/matches/components/match-disclosure";
import { TipsProvider } from "@/features/matches/components/tips";
import type { DetailPlayer, DetailTeam, MatchDetail } from "@/features/matches/detail";
import type { MatchRanks } from "@/features/matches/types";
import { fr } from "@/lib/i18n/fr";

// The row is a client component that calls a server action: the session and the backend stay out of the browser.
jest.mock("@/features/matches/actions", () => ({ readMatchRanks: jest.fn() }));

const ask = jest.mocked(readMatchRanks);
const text = fr.profile.matches.detail;
const MATCH = "EUW1_7654321098";
const gold = { tier: "GOLD", division: "I" } as const;
const VERSION = "16.24.1";
const LABEL = text.toggle("Wukong", "9 / 2 / 7");
const flash = { name: "Saut éclair", image: "SummonerFlash.png" };
const ignite = { name: "Embrasement", image: "SummonerDot.png" };
const electrocute = { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" };
const sorcery = { name: "Sorcellerie", image: "perk-images/Styles/7202_Sorcery.png" };

const player = (over: Partial<DetailPlayer> = {}): DetailPlayer => ({
  index: 0,
  self: false,
  gameName: "Kazuya",
  tagLine: "EUW",
  href: "/summoner/Kazuya-EUW",
  champion: { id: "MonkeyKing", name: "Wukong" },
  kills: 9,
  deaths: 2,
  assists: 7,
  killParticipation: 61.9,
  cs: 189,
  csPerMinute: 7.2,
  damage: 29_412,
  items: [3089, 3020, 0, 0, 0, 0, 3363],
  spells: [flash, ignite],
  keystone: electrocute,
  secondary: sorcery,
  ...over,
});
const team = (side: "blue" | "red", over: Partial<DetailTeam> = {}): DetailTeam => ({
  side,
  win: side === "blue",
  kills: 28,
  deaths: 14,
  assists: 41,
  gold: 62_449,
  // "Bleu" is the first player of the match, "Rouge" the second.
  players: [player(side === "blue" ? { gameName: "Bleu", index: 0 } : { gameName: "Rouge", index: 1 })],
  ...over,
});
const detailOf = (over: Partial<MatchDetail> = {}): MatchDetail => ({ matchId: MATCH, remake: false, ranks: null, maxDamage: 29_412, teams: [team("blue"), team("red")], ...over });

const view = (detail = detailOf(), ranks: MatchRanks | null = null, loading = false) => render(<MatchDetailView detail={detail} version={VERSION} ranks={ranks} loading={loading} />);
const disclose = (detail = detailOf()) =>
  render(
    <MatchDisclosure label={LABEL} detail={detail} version={VERSION}>
      <span>Victoire</span>
    </MatchDisclosure>,
  );
/** The next read of the ranks waits for the answer given to what this returns. */
const waiting = () => {
  let answer: (ranks: MatchRanks | null) => void = () => {};
  ask.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return (ranks: MatchRanks | null) => act(async () => answer(ranks));
};
/** Unfolds or folds the row, and lets an answer that is already there come in. */
const press = () => act(async () => fireEvent.click(toggle()));
/** What says, in the row of each player, that their rank is on its way. */
// The one place that says the ranks are coming; it stays, empty, the rest of the time.
const loadings = () => screen.queryAllByRole("status").filter((status) => status.textContent);
const dashOf = (name: string) => rowOf(name).querySelector('[aria-hidden="true"] > .bg-line-strong');
/** The small crest next to a rank: decorative, so found by its address. */
const crestOf = (gameName: string) => rowOf(gameName).querySelector<HTMLImageElement>('img[src*="ranked-mini-crests"]');
/** The button of the row: its name says which match, `aria-expanded` whether it is unfolded. */
const toggle = () => screen.getByRole("button", { name: LABEL });
const src = (img: Element) => decodeURIComponent(img.getAttribute("src") ?? "");
/** The row of a player, found by the name written in it. */
const rowOf = (gameName: string) => screen.getByText(gameName).closest("li") as HTMLElement;
/** The filled part of the damage bar of a player. */
const barOf = (gameName: string) => rowOf(gameName).querySelector<HTMLElement>(".bg-damage");

beforeEach(() => {
  ask.mockReset().mockResolvedValue(null);
});

describe("MatchDisclosure", () => {
  it("shows the row alone at first, with a button named after its match", () => {
    disclose();

    expect(screen.getByText("Victoire")).toBeInTheDocument();
    expect(toggle()).toHaveAccessibleName("Détail du match\u00a0: Wukong, 9 / 2 / 7");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).not.toHaveAttribute("aria-controls");
    // Level with the first line of a row that is three lines tall on a phone, halfway up from 640 px.
    expect(toggle().parentElement).toHaveClass("items-start", "sm:items-center");
    // The detail is not drawn before it is asked for: no player, no image.
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(document.querySelector("img")).not.toBeInTheDocument();
  });

  it("unfolds the detail under the row, and names it as what the button controls", async () => {
    disclose();

    await press();

    // The name does not change: the state alone says it is unfolded.
    expect(toggle()).toHaveAccessibleName(LABEL);
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    const controlled = document.getElementById(toggle().getAttribute("aria-controls") ?? "");
    expect(controlled).not.toBeNull();
    expect(within(controlled as HTMLElement).getAllByRole("list")).toHaveLength(2);
    // Nothing to press in the detail: the button of the row is the only one.
    expect(screen.getAllByRole("button")).toEqual([toggle()]);
    // The row stays above, outside of what unfolds.
    expect(controlled).not.toContainElement(screen.getByText("Victoire"));
  });

  it("folds the detail back", async () => {
    disclose();

    await press();
    await press();

    expect(toggle()).toHaveAccessibleName(LABEL);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).not.toHaveAttribute("aria-controls");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByText("Victoire")).toBeInTheDocument();
  });

  describe("ranks of the players", () => {
    it("asks for nothing before the match is unfolded", () => {
      disclose();

      expect(ask).not.toHaveBeenCalled();
      expect(loadings()).toHaveLength(0);
    });

    it("asks for the ranks the first time the match is unfolded, the rest of the detail showing at once", async () => {
      const answer = waiting();
      disclose();

      fireEvent.click(toggle());

      expect(ask).toHaveBeenCalledTimes(1);
      expect(ask).toHaveBeenCalledWith(MATCH, 2);
      // The detail came with the list: it does not wait for the ranks.
      expect(screen.getAllByRole("list")).toHaveLength(2);
      expect(rowOf("Bleu")).toHaveTextContent("9 / 2 / 7");
      // One place says that the ranks are coming, in words for who does not see the grey dashes.
      expect(loadings()).toHaveLength(1);
      expect(loadings()[0]).toHaveTextContent("Chargement des rangs");
      expect(dashOf("Bleu")).toBeInTheDocument();
      expect(dashOf("Rouge")).toBeInTheDocument();
      expect(screen.queryByText(fr.profile.ranked.unranked)).not.toBeInTheDocument();
      expect(crestOf("Bleu")).not.toBeInTheDocument();

      await answer([gold, null]);

      expect(loadings()).toHaveLength(0);
      expect(within(rowOf("Bleu")).getByText("Or I")).toBeInTheDocument();
      expect(within(rowOf("Rouge")).getByText("Non classé")).toBeInTheDocument();
      expect(ask).toHaveBeenCalledTimes(1);
    });

    it("asks with the number of players of the two teams together", async () => {
      const blue = team("blue", { players: [player({ gameName: "Un", index: 0 }), player({ gameName: "Deux", index: 1 }), player({ gameName: "Trois", index: 2 })] });
      const red = team("red", { players: [player({ gameName: "Quatre", index: 3 }), player({ gameName: "Cinq", index: 4 })] });
      disclose(detailOf({ matchId: "EUW1_42", teams: [blue, red] }));

      await press();

      expect(ask).toHaveBeenCalledWith("EUW1_42", 5);
    });

    it("draws a small crest next to each rank, for the eye alone", async () => {
      const answer = waiting();
      disclose();
      fireEvent.click(toggle());

      await answer([{ tier: "MASTER", division: null }, null]);

      expect(within(rowOf("Bleu")).getByText("Maître")).toBeInTheDocument();
      expect(crestOf("Bleu")?.getAttribute("src")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/master.svg");
      expect(crestOf("Rouge")?.getAttribute("src")).toContain("/ranked-mini-crests/unranked.svg");
      expect(crestOf("Bleu")).toHaveAttribute("alt", "");
      expect(crestOf("Bleu")).toHaveAttribute("width", "16");
    });

    it("asks for nothing when the ranks came with the match, and shows them at once", async () => {
      disclose(detailOf({ ranks: [null, gold] }));

      await press();

      expect(ask).not.toHaveBeenCalled();
      expect(loadings()).toHaveLength(0);
      expect(within(rowOf("Bleu")).getByText("Non classé")).toBeInTheDocument();
      expect(within(rowOf("Rouge")).getByText("Or I")).toBeInTheDocument();

      await press();
      await press();

      expect(ask).not.toHaveBeenCalled();
      expect(within(rowOf("Rouge")).getByText("Or I")).toBeInTheDocument();
    });

    it("does not ask again when a match whose ranks were read is folded and unfolded", async () => {
      ask.mockResolvedValueOnce([gold, null]);
      disclose();

      await press();
      await press();
      expect(screen.queryByText("Or I")).not.toBeInTheDocument();
      await press();

      expect(ask).toHaveBeenCalledTimes(1);
      expect(loadings()).toHaveLength(0);
      expect(within(rowOf("Bleu")).getByText("Or I")).toBeInTheDocument();
      expect(within(rowOf("Rouge")).getByText("Non classé")).toBeInTheDocument();
    });

    it("shows the detail without ranks when they could not be read", async () => {
      const answer = waiting();
      disclose();
      fireEvent.click(toggle());
      expect(loadings()).toHaveLength(1);

      await answer(null);

      // Nothing waits any more, and nobody is said to be without a rank.
      expect(loadings()).toHaveLength(0);
      expect(screen.queryByText(fr.profile.ranked.unranked)).not.toBeInTheDocument();
      expect(crestOf("Bleu")).not.toBeInTheDocument();
      expect(screen.getAllByRole("list")).toHaveLength(2);
      expect(rowOf("Bleu")).toHaveTextContent("Bleu #EUW9 / 2 / 7");
    });

    it("shows the detail without ranks when the call for them fails outright, and asks again the next time", async () => {
      ask.mockRejectedValueOnce(new Error("offline"));
      disclose();

      await press();

      expect(loadings()).toHaveLength(0);
      expect(screen.queryByText(fr.profile.ranked.unranked)).not.toBeInTheDocument();
      expect(crestOf("Bleu")).not.toBeInTheDocument();
      expect(rowOf("Bleu")).toHaveTextContent("Bleu #EUW9 / 2 / 7");

      ask.mockResolvedValueOnce([gold, null]);
      await press();
      await press();

      expect(ask).toHaveBeenCalledTimes(2);
      expect(within(rowOf("Bleu")).getByText("Or I")).toBeInTheDocument();
    });

    it("asks again each time the match is unfolded, as long as the ranks could not be read", async () => {
      disclose();

      await press();
      expect(ask).toHaveBeenCalledTimes(1);
      // Folding asks for nothing.
      await press();
      expect(ask).toHaveBeenCalledTimes(1);

      await press();
      expect(ask).toHaveBeenCalledTimes(2);
      expect(screen.queryByText(fr.profile.ranked.unranked)).not.toBeInTheDocument();
      await press();

      const answer = waiting();
      fireEvent.click(toggle());
      expect(ask).toHaveBeenCalledTimes(3);
      expect(ask).toHaveBeenLastCalledWith(MATCH, 2);
      expect(loadings()).toHaveLength(1);
      await answer([gold, { tier: "DIAMOND", division: "II" }]);

      expect(within(rowOf("Bleu")).getByText("Or I")).toBeInTheDocument();
      expect(within(rowOf("Rouge")).getByText("Diamant II")).toBeInTheDocument();
      // Read at last: folding and unfolding asks for nothing more.
      await press();
      await press();
      expect(ask).toHaveBeenCalledTimes(3);
    });

    it("does not ask twice when the match is folded and unfolded while the ranks are on their way", async () => {
      const answer = waiting();
      disclose();

      fireEvent.click(toggle());
      fireEvent.click(toggle());
      expect(loadings()).toHaveLength(0);
      fireEvent.click(toggle());

      expect(ask).toHaveBeenCalledTimes(1);
      expect(loadings()).toHaveLength(1);

      await answer([gold, null]);

      expect(loadings()).toHaveLength(0);
      expect(within(rowOf("Bleu")).getByText("Or I")).toBeInTheDocument();
    });

    it("keeps the ranks that arrive while the match is folded, for the next time it is unfolded", async () => {
      const answer = waiting();
      disclose();
      fireEvent.click(toggle());
      fireEvent.click(toggle());

      await answer([gold, null]);
      expect(screen.queryByText("Or I")).not.toBeInTheDocument();
      await press();

      expect(ask).toHaveBeenCalledTimes(1);
      expect(within(rowOf("Bleu")).getByText("Or I")).toBeInTheDocument();
    });
  });
});

describe("MatchDetailView", () => {
  it("names each team by its result and its side, with its score and its gold", () => {
    view();

    const lists = screen.getAllByRole("list");
    expect(lists.map((list) => list.getAttribute("aria-label"))).toEqual(["Victoire · côté bleu", "Défaite · côté rouge"]);
    // The same words on screen, above each team.
    expect(lists.map((list) => list.parentElement?.firstElementChild?.textContent)).toEqual([
      "Victoire · côté bleu28 / 14 / 41 · 62,4\u00a0k or",
      "Défaite · côté rouge28 / 14 / 41 · 62,4\u00a0k or",
    ]);
    expect(screen.getByText("Victoire · côté bleu")).toHaveClass("text-win");
    expect(screen.getByText("Défaite · côté rouge")).toHaveClass("text-loss");
  });

  it("on a phone, draws each player on two lines, the same for all, and lets the heading of a team wrap", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "Un" })] }), team("red", { players: [player({ gameName: "Deux" })] })] }));

    for (const name of ["Un", "Deux"]) {
      const lines = [...rowOf(name).children];
      expect(lines).toHaveLength(2);
      // Boxes on a phone only: from 640 px their content joins the single line of the player.
      for (const line of lines) expect(line).toHaveClass("max-sm:flex", "max-sm:w-full", "sm:contents");
      // Champion, spells and runes, name and rank, then the score against the right edge.
      expect(lines[0]?.textContent).toBe(`Wukong${name} #EUW9 / 2 / 762\u00a0% KP`);
      expect(within(lines[0] as HTMLElement).getByText("9 / 2 / 7")).toHaveClass("max-sm:items-end");
      // CS, the bar of damage on the room left, then the items.
      expect(lines[1]?.textContent).toBe(`189 CS7,2/min29,4\u00a0k${text.damage}`);
      expect(barOf(name)?.parentElement?.parentElement).toHaveClass("max-sm:flex-1", "sm:w-38");
      expect(lines[1]?.lastElementChild).toHaveClass("shrink-0");
    }
    expect(screen.getByText("Victoire · côté bleu").parentElement).toHaveClass("flex-wrap");
  });

  it("gives the win to the red side when it won", () => {
    view(detailOf({ teams: [team("blue", { win: false }), team("red", { win: true })] }));

    expect(screen.getAllByRole("list").map((list) => list.getAttribute("aria-label"))).toEqual(["Défaite · côté bleu", "Victoire · côté rouge"]);
  });

  it("gives nobody the win or the loss of a remake", () => {
    view(detailOf({ remake: true }));

    expect(screen.getAllByRole("list").map((list) => list.getAttribute("aria-label"))).toEqual(["Partie annulée · côté bleu", "Partie annulée · côté rouge"]);
    expect(screen.queryByText(/Victoire|Défaite/)).not.toBeInTheDocument();
    expect(screen.getByText("Partie annulée · côté bleu")).not.toHaveClass("text-win");
  });

  it("writes the gold of a team under a thousand without a unit of thousands", () => {
    view(detailOf({ teams: [team("blue", { kills: 0, deaths: 0, assists: 0, gold: 950 }), team("red")] }));

    expect(screen.getByText("0 / 0 / 0 · 950 or")).toBeInTheDocument();
  });

  it("lists the players of a team in its order, each with their score", () => {
    const players = [player({ gameName: "Un", kills: 1, deaths: 2, assists: 3 }), player({ gameName: "Deux", kills: 0, deaths: 0, assists: 12 })];
    view(detailOf({ teams: [team("blue", { players }), team("red")] }));

    const rows = within(screen.getByRole("list", { name: "Victoire · côté bleu" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      `WukongUn #EUW1 / 2 / 362\u00a0% KP189 CS7,2/min29,4\u00a0k${text.damage}`,
      `WukongDeux #EUW0 / 0 / 1262\u00a0% KP189 CS7,2/min29,4\u00a0k${text.damage}`,
    ]);
  });

  it("writes under the score of a player their share of the kills of their team, as a whole percentage", () => {
    const players = [
      player({ gameName: "Un", killParticipation: 61.9 }),
      player({ gameName: "Deux", killParticipation: 0 }),
      player({ gameName: "Trois", killParticipation: 100 }),
      player({ gameName: "Quatre", killParticipation: 35.5 }),
    ];
    view(detailOf({ teams: [team("blue", { players }), team("red")] }));

    expect(within(rowOf("Un")).getByText("62 % KP")).toBeInTheDocument();
    // Under the score, in the same column.
    expect(within(rowOf("Un")).getByText("62 % KP").parentElement).toHaveTextContent("9 / 2 / 762 % KP");
    expect(within(rowOf("Deux")).getByText("0 % KP")).toBeInTheDocument();
    expect(within(rowOf("Trois")).getByText("100 % KP")).toBeInTheDocument();
    expect(within(rowOf("Quatre")).getByText("36 % KP")).toBeInTheDocument();
  });

  it("writes no share of kills for the players of a team without a kill", () => {
    const blue = team("blue", { kills: 0, players: [player({ gameName: "Sans", kills: 0, deaths: 4, assists: 0, killParticipation: null })] });
    view(detailOf({ teams: [blue, team("red")] }));

    expect(rowOf("Sans").textContent).toBe(`WukongSans #EUW0 / 4 / 0189 CS7,2/min29,4\u00a0k${text.damage}`);
    expect(rowOf("Sans").textContent).not.toContain("KP");
    // The other team keeps its own.
    expect(within(rowOf("Rouge")).getByText("62 % KP")).toBeInTheDocument();
  });

  it("writes the minions of a player, and under them their rate with one decimal", () => {
    const players = [
      player({ gameName: "Un", cs: 189, csPerMinute: 7.2 }),
      player({ gameName: "Deux", cs: 231, csPerMinute: 8.18 }),
      // A support, and a match that lasted no time.
      player({ gameName: "Trois", cs: 24, csPerMinute: 0.85 }),
      player({ gameName: "Quatre", cs: 0, csPerMinute: 0 }),
    ];
    view(detailOf({ teams: [team("blue", { players }), team("red")] }));

    expect(within(rowOf("Un")).getByText("7,2/min").parentElement).toHaveTextContent("189 CS7,2/min");
    expect(within(rowOf("Deux")).getByText("8,2/min").parentElement).toHaveTextContent("231 CS8,2/min");
    expect(within(rowOf("Trois")).getByText("0,9/min").parentElement).toHaveTextContent("24 CS0,9/min");
    expect(within(rowOf("Quatre")).getByText("0,0/min").parentElement).toHaveTextContent("0 CS0,0/min");
  });

  describe("ranks of the players", () => {
    const five = () => {
      // The red side is listed first in the match here: the place of a player is not their row.
      const blue = team("blue", { players: [player({ gameName: "Un", index: 3 }), player({ gameName: "Deux", index: 4 })] });
      const red = team("red", { players: [player({ gameName: "Trois", index: 0 }), player({ gameName: "Quatre", index: 1, href: null }), player({ gameName: "Cinq", index: 2 })] });
      return detailOf({ teams: [blue, red] });
    };
    const ranks: MatchRanks = [gold, null, { tier: "MASTER", division: null }, { tier: "IRON", division: "IV" }, { tier: "EMERALD", division: "III" }];

    it("writes under the name of each player the rank at their place in the match", () => {
      view(five(), ranks);

      expect(rowOf("Un")).toHaveTextContent("Un #EUWFer IV9 / 2 / 7");
      expect(rowOf("Deux")).toHaveTextContent("Deux #EUWÉmeraude III9 / 2 / 7");
      expect(rowOf("Trois")).toHaveTextContent("Trois #EUWOr I9 / 2 / 7");
      expect(rowOf("Quatre")).toHaveTextContent("Quatre #EUWNon classé9 / 2 / 7");
      // No division from Master up.
      expect(rowOf("Cinq")).toHaveTextContent("Cinq #EUWMaître9 / 2 / 7");
      expect(loadings()).toHaveLength(0);
    });

    it("draws the small crest of each tier, and the one of a player without a rank", () => {
      view(five(), ranks);

      const crest = (gameName: string) => /ranked-mini-crests\/(\w+)\.svg$/.exec(crestOf(gameName)?.getAttribute("src") ?? "")?.[1];
      expect(["Un", "Deux", "Trois", "Quatre", "Cinq"].map(crest)).toEqual(["iron", "emerald", "gold", "unranked", "master"]);
      // The address of CommunityDragon as it is: an SVG has nothing to gain from the optimizer.
      expect(crestOf("Trois")?.getAttribute("src")).toBe("https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/gold.svg");
      // The words next to it say the rank: the crest is not read aloud.
      expect(crestOf("Trois")).toHaveAttribute("alt", "");
      expect(within(rowOf("Trois")).getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual(["Saut éclair", "Embrasement", "Électrocution", "Sorcellerie"]);
      expect(crestOf("Trois")).toHaveAttribute("width", "16");
      expect(crestOf("Trois")).toHaveAttribute("height", "16");
    });

    it("writes the rank in the link of a player who has a page, and as plain text for the others", () => {
      view(five(), ranks);

      expect(within(rowOf("Trois")).getByRole("link")).toHaveTextContent("Trois #EUWOr I");
      expect(within(rowOf("Trois")).getByRole("link")).toHaveAttribute("href", "/summoner/Kazuya-EUW");
      expect(within(rowOf("Quatre")).queryByRole("link")).not.toBeInTheDocument();
      expect(within(rowOf("Quatre")).getByText("Non classé")).toBeInTheDocument();
    });

    it("says once that the ranks are on their way, and draws a dash for each player", () => {
      view(five(), null, true);

      // The words are for a screen reader, said once; the grey dashes are for the eye.
      expect(loadings()).toHaveLength(1);
      expect(screen.getByText(text.ranksLoading)).toHaveClass("sr-only");
      expect(["Un", "Deux", "Trois", "Quatre", "Cinq"].map((name) => dashOf(name) !== null)).toEqual([true, true, true, true, true]);
      expect(within(rowOf("Un")).queryByRole("status")).not.toBeInTheDocument();
      expect(screen.queryByText(fr.profile.ranked.unranked)).not.toBeInTheDocument();
      expect(crestOf("Un")).not.toBeInTheDocument();
    });

    it("writes nothing under the names when the ranks are neither known nor asked for", () => {
      view(five());

      expect(loadings()).toHaveLength(0);
      expect(screen.queryByText(fr.profile.ranked.unranked)).not.toBeInTheDocument();
      expect(document.querySelector('img[src*="ranked-mini-crests"]')).not.toBeInTheDocument();
      expect(rowOf("Un")).toHaveTextContent("Un #EUW9 / 2 / 7");
    });

    it("shows the ranks it has rather than a wait", () => {
      view(five(), ranks, true);

      expect(loadings()).toHaveLength(0);
      expect(within(rowOf("Trois")).getByText("Or I")).toBeInTheDocument();
    });

    it("writes the rank of a player without a name too", () => {
      const bot = player({ gameName: "", tagLine: "", href: null, index: 1 });
      view(detailOf({ teams: [team("blue", { players: [bot] }), team("red", { players: [] })] }), [null, { tier: "SILVER", division: "II" }]);

      expect(screen.getByText(text.unnamed).closest("li")).toHaveTextContent(`${text.unnamed}Argent II9 / 2 / 7`);
    });
  });

  it("sets apart the row of the player of the profile, and no other", () => {
    view(detailOf({ teams: [team("blue"), team("red", { players: [player({ gameName: "Rouge" }), player({ gameName: "Moi", self: true })] })] }));

    expect(rowOf("Moi")).toHaveClass("bg-self");
    expect(screen.getAllByRole("listitem").filter((row) => row.classList.contains("bg-self"))).toHaveLength(1);
  });

  it("links a Riot ID to its profile, without asking for the page before a click", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "Mid Or Feed", tagLine: "FR1", href: "/summoner/Mid%20Or%20Feed-FR1" })] }), team("red")] }));

    const link = within(rowOf("Mid Or Feed")).getByRole("link");
    expect(link).toHaveTextContent("Mid Or Feed #FR1");
    expect(link).toHaveAttribute("href", "/summoner/Mid%20Or%20Feed-FR1");
    // 44 px for a finger; a long name is cut inside the link, which keeps its height.
    expect(link).toHaveClass("min-h-11");
    expect(link.className).not.toMatch(/white/);
    expect(link).not.toHaveClass("truncate");
    expect(link.firstElementChild).toHaveClass("truncate");
    expect(link.firstElementChild).toHaveTextContent("Mid Or Feed #FR1");
  });

  it("writes as plain text a Riot ID that has no page", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "Kazu-ya", href: null })] }), team("red")] }));

    expect(within(rowOf("Kazu-ya")).queryByRole("link")).not.toBeInTheDocument();
    expect(rowOf("Kazu-ya")).toHaveTextContent("Kazu-ya #EUW");
  });

  it("writes a player without a name as such, without a lone tag or a link", () => {
    const bot = player({ gameName: "", tagLine: "", href: null, kills: 1, deaths: 2, assists: 3 });
    view(detailOf({ teams: [team("blue", { players: [bot] }), team("red")] }));

    const [row] = within(screen.getByRole("list", { name: "Victoire · côté bleu" })).getAllByRole("listitem");
    expect(row?.textContent).toBe(`Wukong${text.unnamed}1 / 2 / 362\u00a0% KP189 CS7,2/min29,4\u00a0k${text.damage}`);
    expect(text.unnamed).toBe("Joueur sans nom");
    expect(row?.textContent).not.toContain("#");
    expect(within(row as HTMLElement).queryByRole("link")).not.toBeInTheDocument();
  });

  it("never links a player without a name, whatever address comes with them", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "", tagLine: "EUW", href: null })] }), team("red")] }));

    const row = screen.getByText(text.unnamed).closest("li") as HTMLElement;
    expect(row.textContent).not.toContain("#EUW");
    expect(within(row).queryByRole("link")).not.toBeInTheDocument();
  });

  it("draws each damage bar against the most damage of the match", () => {
    const blue = team("blue", { players: [player({ gameName: "Plein", damage: 40_000 }), player({ gameName: "Quart", damage: 10_000 })] });
    const red = team("red", { players: [player({ gameName: "Demi", damage: 20_000 }), player({ gameName: "Rien", damage: 0 })] });
    view(detailOf({ maxDamage: 40_000, teams: [blue, red] }));

    expect(barOf("Plein")).toHaveStyle({ width: "100%" });
    expect(barOf("Quart")).toHaveStyle({ width: "25%" });
    // The other team is measured against the same maximum.
    expect(barOf("Demi")).toHaveStyle({ width: "50%" });
    expect(barOf("Rien")).toHaveStyle({ width: "0%" });
    // The bar is for the eye: the figure next to it says the same to everyone.
    expect(barOf("Quart")?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(rowOf("Quart").textContent).toContain(`10,0\u00a0k${text.damage}`);
    expect(rowOf("Rien").textContent).toContain(`7,2/min0${text.damage}`);
  });

  it("draws empty bars, not broken ones, when nobody dealt damage", () => {
    view(detailOf({ maxDamage: 0, teams: [team("blue", { players: [player({ gameName: "Rien", damage: 0 })] }), team("red", { players: [player({ gameName: "Rouge", damage: 0 })] })] }));

    expect(barOf("Rien")).toHaveStyle({ width: "0%" });
  });

  it("draws the spells and the runes of a player with their names", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "Seul" })] }), team("red", { players: [] })] }));

    const images = within(rowOf("Seul")).getAllByRole("img");
    expect(images.map((image) => image.getAttribute("alt"))).toEqual(["Saut éclair", "Embrasement", "Électrocution", "Sorcellerie"]);
    // Their name is in their tip, which a finger can open: no `title`, that a mouse alone shows.
    expect(images.map((image) => image.getAttribute("title"))).toEqual([null, null, null, null]);
    expect(src(images[0] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/spell/SummonerFlash.png");
    expect(src(images[1] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/spell/SummonerDot.png");
    // Rune images do not depend on the version.
    expect(src(images[2] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/Domination/Electrocute/Electrocute.png");
    expect(src(images[3] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/7202_Sorcery.png");
  });

  describe("tip of a spell or a rune", () => {
    // The detail is drawn inside the list of matches, which holds the one tip.
    const listed = () =>
      render(
        <TipsProvider items={{}}>
          <MatchDetailView detail={detailOf({ teams: [team("blue", { players: [player({ gameName: "Seul" })] }), team("red", { players: [] })] })} version={VERSION} ranks={null} loading={false} />
        </TipsProvider>,
      );
    const slotOf = (name: string) => within(rowOf("Seul")).getByRole("img", { name }).parentElement as HTMLElement;
    const tip = () => screen.queryByRole("tooltip");
    // jsdom has no PointerEvent: the kind of pointer is written on the event, where React reads it.
    const byTouch = (event: Event) => Object.defineProperty(event, "pointerType", { value: "touch" });

    it.each([
      ["a spell", "Saut éclair", "/cdn/16.24.1/img/spell/SummonerFlash.png"],
      ["a keystone", "Électrocution", "/cdn/img/perk-images/Styles/Domination/Electrocute/Electrocute.png"],
      ["a rune tree", "Sorcellerie", "/cdn/img/perk-images/Styles/7202_Sorcery.png"],
    ])("shows the image and the French name of %s under the pointer, without a price or a text", (_label, name, image) => {
      listed();
      expect(tip()).not.toBeInTheDocument();

      fireEvent.pointerEnter(slotOf(name));

      expect(tip()?.textContent).toBe(name);
      expect(tip()?.querySelector("p")).toBeNull();
      expect([...(tip()?.querySelectorAll("img") ?? [])].map(src)).toEqual([expect.stringContaining(image)]);

      fireEvent.pointerLeave(slotOf(name));

      expect(tip()).not.toBeInTheDocument();
    });

    it.each([["Embrasement"], ["Électrocution"]])("opens the tip of %s at a touch, and closes it at a touch elsewhere", (name) => {
      listed();
      const slot = slotOf(name);

      // A finger comes on the slot, then lifts.
      fireEvent(slot, byTouch(createEvent.pointerOver(slot)));
      fireEvent(slot, byTouch(createEvent.pointerOut(slot)));
      expect(tip()).toHaveTextContent(name);

      fireEvent(document.body, byTouch(createEvent.pointerDown(document.body)));
      expect(tip()).not.toBeInTheDocument();
    });

    it("shows no tip for an empty slot", () => {
      render(
        <TipsProvider items={{}}>
          <MatchDetailView detail={detailOf({ teams: [team("blue", { players: [player({ gameName: "Seul", spells: [null, ignite], keystone: null, secondary: null })] }), team("red", { players: [] })] })} version={VERSION} ranks={null} loading={false} />
        </TipsProvider>,
      );

      const empty = [...rowOf("Seul").querySelectorAll<HTMLElement>(".size-3\\.5")].filter((slot) => !slot.querySelector("img"));
      // The first spell, the keystone and the tree: without this count, a loop over nothing would pass.
      expect(empty).toHaveLength(3);
      for (const slot of empty) {
        fireEvent.pointerEnter(slot);
        expect(tip()).not.toBeInTheDocument();
      }
    });
  });

  it("keeps an empty slot for a spell or a rune Data Dragon does not name", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "Seul", spells: [null, ignite], keystone: null, secondary: null })] }), team("red", { players: [] })] }));

    expect(within(rowOf("Seul")).getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual(["Embrasement"]);
    // Four slots all the same: the icons of the other players stay aligned.
    expect(rowOf("Seul").querySelectorAll(".size-3\\.5")).toHaveLength(4);
  });

  it("draws the champion and the items of a player in the small size of the detail", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "Seul", spells: [null, null], keystone: null, secondary: null })] }), team("red", { players: [] })] }));

    const images = [...rowOf("Seul").querySelectorAll("img")];
    expect(src(images[0] as Element)).toContain("/cdn/16.24.1/img/champion/MonkeyKing.png");
    expect(images[0]).toHaveAttribute("width", "32");
    // The name of the champion is written for who does not see its portrait.
    expect(within(rowOf("Seul")).getByText("Wukong")).toHaveClass("sr-only");
    const items = images.slice(1);
    expect(items.map((image) => /item\/(\d+)\.png/.exec(src(image))?.[1])).toEqual(["3089", "3020", "3363"]);
    expect(items.map((image) => image.getAttribute("width"))).toEqual(["20", "20", "20"]);
    // Seven slots, the empty ones too: six in the grid, the trinket next to it.
    const grid = items[0]?.parentElement?.parentElement;
    expect(grid?.children).toHaveLength(6);
    expect(grid?.parentElement?.children).toHaveLength(2);
    expect(grid?.parentElement?.lastElementChild).toContainElement(items[2] as HTMLElement);
  });
});
