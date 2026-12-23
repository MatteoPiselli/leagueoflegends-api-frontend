import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MatchDetailView } from "@/features/matches/components/match-detail";
import { MatchDisclosure } from "@/features/matches/components/match-disclosure";
import type { DetailPlayer, DetailTeam, MatchDetail } from "@/features/matches/detail";
import { fr } from "@/lib/i18n/fr";

const text = fr.profile.matches.detail;
const VERSION = "16.24.1";
const HREF = "/summoner/Mid%20Or%20Feed-FR1?match=EUW1_7654321";
const LABEL = text.toggle("Wukong", "9 / 2 / 7");
const flash = { name: "Saut éclair", image: "SummonerFlash.png" };
const ignite = { name: "Embrasement", image: "SummonerDot.png" };
const electrocute = { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" };
const sorcery = { name: "Sorcellerie", image: "perk-images/Styles/7202_Sorcery.png" };

const player = (over: Partial<DetailPlayer> = {}): DetailPlayer => ({
  self: false,
  gameName: "Kazuya",
  tagLine: "EUW",
  href: "/summoner/Kazuya-EUW",
  champion: { id: "MonkeyKing", name: "Wukong" },
  kills: 9,
  deaths: 2,
  assists: 7,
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
  players: [player({ gameName: side === "blue" ? "Bleu" : "Rouge" })],
  ...over,
});
const detailOf = (over: Partial<MatchDetail> = {}): MatchDetail => ({ remake: false, maxDamage: 29_412, teams: [team("blue"), team("red")], ...over });

const view = (detail = detailOf()) => render(<MatchDetailView detail={detail} version={VERSION} href={HREF} />);
const disclose = (linked?: boolean) =>
  render(
    <MatchDisclosure label={LABEL} detail={detailOf()} version={VERSION} href={HREF} linked={linked}>
      <span>Victoire</span>
    </MatchDisclosure>,
  );
/** The button of the row: its name says which match, `aria-expanded` whether it is unfolded. */
const toggle = () => screen.getByRole("button", { name: LABEL });
const copyButton = () => screen.queryByRole("button", { name: text.copy.idle });
const src = (img: Element) => decodeURIComponent(img.getAttribute("src") ?? "");
/** The row of a player, found by the name written in it. */
const rowOf = (gameName: string) => screen.getByText(gameName).closest("li") as HTMLElement;
/** The filled part of the damage bar of a player. */
const barOf = (gameName: string) => rowOf(gameName).querySelector<HTMLElement>(".bg-damage");

const scrollIntoView = jest.fn();
const writeText = jest.fn<Promise<void>, [string]>();
/** jsdom has no clipboard: the page gets this one, or none. */
const clipboard = (value: { writeText: typeof writeText } | undefined) => Object.defineProperty(navigator, "clipboard", { value, configurable: true });

beforeEach(() => {
  scrollIntoView.mockReset();
  // jsdom does not define it.
  Element.prototype.scrollIntoView = scrollIntoView;
  writeText.mockReset().mockResolvedValue();
  clipboard({ writeText });
});

describe("MatchDisclosure", () => {
  it("shows the row alone at first, with a button named after its match", () => {
    disclose();

    expect(screen.getByText("Victoire")).toBeInTheDocument();
    expect(toggle()).toHaveAccessibleName("Détail du match : Wukong, 9 / 2 / 7");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).not.toHaveAttribute("aria-controls");
    // The detail is not drawn before it is asked for: no player, no image, no link to copy.
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(document.querySelector("img")).not.toBeInTheDocument();
    expect(copyButton()).not.toBeInTheDocument();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("unfolds the detail under the row, and names it as what the button controls", () => {
    disclose();

    fireEvent.click(toggle());

    // The name does not change: the state alone says it is unfolded.
    expect(toggle()).toHaveAccessibleName(LABEL);
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    const controlled = document.getElementById(toggle().getAttribute("aria-controls") ?? "");
    expect(controlled).not.toBeNull();
    expect(within(controlled as HTMLElement).getAllByRole("list")).toHaveLength(2);
    expect(within(controlled as HTMLElement).getByRole("button", { name: text.copy.idle })).toBeInTheDocument();
    // The row stays above, outside of what unfolds.
    expect(controlled).not.toContainElement(screen.getByText("Victoire"));
    // Unfolding by hand does not move the page.
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("folds the detail back", () => {
    disclose();

    fireEvent.click(toggle());
    fireEvent.click(toggle());

    expect(toggle()).toHaveAccessibleName(LABEL);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).not.toHaveAttribute("aria-controls");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByText("Victoire")).toBeInTheDocument();
  });

  it("opens the match of a link from the start, and brings the page to it once", () => {
    const { rerender } = disclose(true);

    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("list")).toHaveLength(2);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(scrollIntoView.mock.contexts[0]).toContainElement(toggle());

    // Drawn again with the same link: the page does not jump back.
    rerender(
      <MatchDisclosure label={LABEL} detail={detailOf()} version={VERSION} href={HREF} linked>
        <span>Victoire</span>
      </MatchDisclosure>,
    );
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("lets the match of a link be folded like any other", () => {
    disclose(true);

    fireEvent.click(toggle());

    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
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
      `WukongUn #EUW1 / 2 / 329,4\u00a0k${text.damage}`,
      `WukongDeux #EUW0 / 0 / 1229,4\u00a0k${text.damage}`,
    ]);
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
    // Tall enough for a finger; a long name is cut inside the link, which keeps its height.
    expect(link).toHaveClass("min-h-10");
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
    expect(row?.textContent).toBe(`Wukong${text.unnamed}1 / 2 / 329,4\u00a0k${text.damage}`);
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
    expect(rowOf("Rien").textContent).toContain(`9 / 2 / 70${text.damage}`);
  });

  it("draws empty bars, not broken ones, when nobody dealt damage", () => {
    view(detailOf({ maxDamage: 0, teams: [team("blue", { players: [player({ gameName: "Rien", damage: 0 })] }), team("red", { players: [player({ gameName: "Rouge", damage: 0 })] })] }));

    expect(barOf("Rien")).toHaveStyle({ width: "0%" });
  });

  it("draws the spells and the runes of a player with their names", () => {
    view(detailOf({ teams: [team("blue", { players: [player({ gameName: "Seul" })] }), team("red", { players: [] })] }));

    const images = within(rowOf("Seul")).getAllByRole("img");
    expect(images.map((image) => image.getAttribute("alt"))).toEqual(["Saut éclair", "Embrasement", "Électrocution", "Sorcellerie"]);
    expect(images.map((image) => image.getAttribute("title"))).toEqual(["Saut éclair", "Embrasement", "Électrocution", "Sorcellerie"]);
    expect(src(images[0] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/spell/SummonerFlash.png");
    expect(src(images[1] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/spell/SummonerDot.png");
    // Rune images do not depend on the version.
    expect(src(images[2] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/Domination/Electrocute/Electrocute.png");
    expect(src(images[3] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/7202_Sorcery.png");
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
    expect(items.map((image) => image.getAttribute("width"))).toEqual(["22", "22", "22"]);
    // Seven slots, the empty ones too.
    expect(items[0]?.parentElement?.parentElement?.children).toHaveLength(7);
  });

  describe("link to the match", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const copy = async () => {
      fireEvent.click(screen.getByRole("button", { name: text.copy.idle }));
      // The clipboard answers later.
      await act(async () => {});
    };
    const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

    it("copies the whole address of the match, site included", async () => {
      view();

      await copy();

      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith(`${window.location.origin}${HREF}`);
      expect(writeText.mock.calls[0]?.[0]).toBe("http://localhost/summoner/Mid%20Or%20Feed-FR1?match=EUW1_7654321");
    });

    it("says the link is copied, then reads as before after two seconds", async () => {
      view();

      await copy();
      const button = screen.getByRole("button", { name: text.copy.copied });
      // Said aloud too, without moving the focus.
      expect(within(button).getByText(text.copy.copied)).toHaveAttribute("aria-live", "polite");

      wait(1_999);
      expect(screen.getByRole("button", { name: text.copy.copied })).toBeInTheDocument();
      wait(1);
      expect(screen.getByRole("button", { name: text.copy.idle })).toBe(button);
    });

    it("copies again after the button reads as before", async () => {
      view();

      await copy();
      wait(2_000);
      await copy();

      expect(writeText).toHaveBeenCalledTimes(2);
      expect(screen.getByRole("button", { name: text.copy.copied })).toBeInTheDocument();
    });

    it("says the copy failed when the browser refuses, then reads as before", async () => {
      writeText.mockRejectedValue(new DOMException("denied", "NotAllowedError"));
      view();

      await copy();

      expect(screen.getByRole("button", { name: text.copy.failed })).toBeInTheDocument();
      wait(2_000);
      expect(screen.getByRole("button", { name: text.copy.idle })).toBeInTheDocument();
    });

    it("says the copy failed on a page without a clipboard", async () => {
      clipboard(undefined);
      view();

      await copy();

      expect(screen.getByRole("button", { name: text.copy.failed })).toBeInTheDocument();
    });
  });
});
