import { createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { GameIconSlot } from "@/features/matches/components/game-icon";
import { Items } from "@/features/matches/components/items";
import { TipSlot, TipsProvider, useTips } from "@/features/matches/components/tips";
import { statIconsUrl } from "@/lib/cdragon";
import { itemUrl, type GameItem } from "@/lib/ddragon";
import { readItemText, type TextTone } from "@/lib/item-text";

const VERSION = "16.24.1";
const EDGE: GameItem = {
  name: "Lame du crépuscule de Draktharr",
  gold: 3000,
  text: readItemText(
    "<mainText><stats><attention>+55</attention> dégâts d'attaque<br><attention>10</attention> létalité</stats><br><br><passive>Galvanisation</passive><br>Infliger des dégâts déclenche <keyword>Énergisé</keyword> si l'effet est prêt.</mainText>",
  ),
};
const BOOTS: GameItem = { name: "Bottes", gold: 300, text: [[{ text: "+25", tone: "strong" }, { text: " vitesse de déplacement", tone: "plain" }]] };
// A trinket: not bought, and Data Dragon says nothing more of this one.
const LENS: GameItem = { name: "Altération longue-vue", gold: 0, text: [] };
const KNOWN: Record<number, GameItem> = { 6691: EDGE, 1001: BOOTS, 3363: LENS };

const src = (img: Element | null) => decodeURIComponent(img?.getAttribute("src") ?? "");
const tip = () => screen.queryByRole("tooltip");

// The spies on the window are taken away even when the test that set them fails.
afterEach(() => jest.restoreAllMocks());

/** The slot of an item as `Items` draws one: its tip is what the list knows of the item. */
function ItemSlot({ id, className, children }: { id: number; className?: string; children: ReactNode }) {
  const item = useTips()?.item(id);
  return (
    <TipSlot tip={item && { icon: itemUrl(VERSION, id), name: item.name, gold: item.gold, lines: item.text }} className={className}>
      {children}
    </TipSlot>
  );
}
/** The slots of the ids given, each under a test id of its own, in a list of matches that knows `items`. */
const drawSlots = (ids: number[], items: Record<number, GameItem> = KNOWN) =>
  render(
    <TipsProvider items={items}>
      {ids.map((id) => (
        <ItemSlot key={id} id={id} className="size-7">
          <i data-testid={`slot-${id}`} />
        </ItemSlot>
      ))}
    </TipsProvider>,
  );
const slot = (id: number) => screen.getByTestId(`slot-${id}`).parentElement as HTMLElement;
/** Puts the slot at a place of the window, which jsdom never lays out. */
const place = (element: HTMLElement, left: number, top: number, size = 28) => {
  element.getBoundingClientRect = () => ({ left, top, width: size, height: size, right: left + size, bottom: top + size, x: left, y: top, toJSON: () => ({}) });
};

/** Where the sheet is put behind an icon, in px: the browser may write `-0px`, and the scale gives floats. */
const offset = (style: CSSStyleDeclaration | undefined) => (style?.backgroundPosition ?? "").split(" ").map(parseFloat);
/** A cell of 24 px of the sheet, once its drawing of 20 px fills the 16 px of an icon. */
const CELL = (24 * 16) / 20;
const expectCell = (style: CSSStyleDeclaration | undefined, [column, row]: readonly [number, number]) => {
  const [left, top] = offset(style);
  expect(offset(style)).toHaveLength(2);
  expect(left).toBeCloseTo(-column * CELL, 3);
  expect(top).toBeCloseTo(-row * CELL, 3);
};

describe("TipSlot of an item", () => {
  it("draws what it is given in a slot with the classes asked for, and no tip at first", () => {
    drawSlots([6691]);

    expect(slot(6691).tagName).toBe("SPAN");
    expect(slot(6691)).toHaveClass("size-7");
    expect(tip()).not.toBeInTheDocument();
  });

  it("shows the tip of its item while the pointer is on it", () => {
    drawSlots([6691]);

    fireEvent.pointerEnter(slot(6691));

    const shown = tip() as HTMLElement;
    expect(shown).toBeInTheDocument();
    expect(within(shown).getByText("Lame du crépuscule de Draktharr").tagName).toBe("STRONG");
    // Fixed to the window, and never under the pointer: it would take the item away from it.
    expect(shown).toHaveClass("fixed", "pointer-events-none");

    fireEvent.pointerLeave(slot(6691));

    expect(tip()).not.toBeInTheDocument();
  });

  it("writes the price of the item with its thousands apart", () => {
    drawSlots([6691, 1001]);

    fireEvent.pointerEnter(slot(6691));
    expect(within(tip() as HTMLElement).getByText(/^3\s000 or$/)).toHaveClass("text-gold");

    fireEvent.pointerEnter(slot(1001));
    expect(within(tip() as HTMLElement).getByText("300 or")).toHaveClass("text-gold");
  });

  it("writes no price for an item that is not bought", () => {
    drawSlots([3363]);

    fireEvent.pointerEnter(slot(3363));

    expect(tip()).toHaveTextContent("Altération longue-vue");
    expect(tip()?.textContent).toBe("Altération longue-vue");
    expect(tip()?.querySelector("p")).toBeNull();
  });

  it("writes the text of the item line by line, each piece in its tone", () => {
    drawSlots([6691]);

    fireEvent.pointerEnter(slot(6691));

    const lines = [...(tip() as HTMLElement).querySelectorAll("p")];
    // A statistic has its icon in place of the plus.
    expect(lines.map((line) => line.textContent)).toEqual(["55 dégâts d'attaque", "10 létalité", "Galvanisation", "Infliger des dégâts déclenche Énergisé si l'effet est prêt."]);
    const pieces = lines.slice(2).map((line) => [...line.children].map((piece) => [piece.tagName, piece.textContent, piece.className]));
    expect(pieces).toEqual([
      [["SPAN", "Galvanisation", "font-semibold text-ink"]],
      [
        ["SPAN", "Infliger des dégâts déclenche ", ""],
        ["SPAN", "Énergisé", "text-gold"],
        ["SPAN", " si l'effet est prêt.", ""],
      ],
    ]);
  });

  it.each<[TextTone, string]>([
    ["physical", "text-stat-physical"],
    ["lethal", "text-stat-lethal"],
    ["ability", "text-stat-magic"],
    ["magic", "text-stat-mana"],
    ["health", "text-stat-health"],
    ["pale", "text-stat-pale"],
    ["strong", "text-gold"],
    ["title", "font-semibold text-ink"],
    ["plain", ""],
  ])("writes a piece in the %s tone with the classes %j", (tone, classes) => {
    drawSlots([1], { 1: { name: "Objet", gold: 1, text: [[{ text: "Inflige ", tone: "plain" }, { text: "des dégâts", tone }, { text: " en plus.", tone: "plain" }]] } });

    fireEvent.pointerEnter(slot(1));

    const [line] = [...(tip() as HTMLElement).querySelectorAll("p")];
    expect([...(line?.children ?? [])].map((piece) => [piece.tagName, piece.textContent, piece.className])).toEqual([
      ["SPAN", "Inflige ", ""],
      ["SPAN", "des dégâts", classes],
      ["SPAN", " en plus.", ""],
    ]);
  });

  it("writes in the colour of its subject the text Data Dragon marks with it, and keeps the gold for the rest", () => {
    const text = readItemText("Inflige <physicalDamage>40 pts de dégâts physiques</physicalDamage> et <magicDamage>20 pts de dégâts magiques</magicDamage>, puis <status>ralentit</status>.");
    drawSlots([1], { 1: { name: "Objet", gold: 1, text } });

    fireEvent.pointerEnter(slot(1));

    const within_ = within(tip() as HTMLElement);
    expect(within_.getByText("40 pts de dégâts physiques")).toHaveClass("text-stat-physical");
    expect(within_.getByText("40 pts de dégâts physiques")).not.toHaveClass("text-gold");
    expect(within_.getByText("20 pts de dégâts magiques")).toHaveClass("text-stat-mana");
    expect(within_.getByText("ralentit")).toHaveClass("text-gold");
  });

  describe("line of statistic", () => {
    const line = (text: GameItem["text"][number]): GameItem => ({ name: "Objet", gold: 1, text: [text] });
    /** The lines of the tip of the one item drawn, as elements. */
    const linesOf = (item: GameItem) => {
      drawSlots([1], { 1: item });
      fireEvent.pointerEnter(slot(1));
      return [...(tip() as HTMLElement).querySelectorAll("p")];
    };
    /** The icon, the figure and the name of a line of statistic. */
    const parts = (drawn: Element | undefined) => {
      const [icon, words] = [...(drawn?.children ?? [])] as [HTMLElement, HTMLElement];
      return { icon, words, figure: words.querySelector("strong") as HTMLElement };
    };

    it("draws the icon of the statistic, its figure in the colour of the icon, then its name", () => {
      drawSlots([6691]);

      fireEvent.pointerEnter(slot(6691));

      const [attack, lethality] = [...(tip() as HTMLElement).querySelectorAll("p")];
      expect(attack?.children).toHaveLength(2);
      const drawn = parts(attack);
      expect(drawn.icon.tagName).toBe("SPAN");
      expect(drawn.icon).toHaveAttribute("aria-hidden", "true");
      expect(drawn.icon).toBeEmptyDOMElement();
      expect(drawn.icon).toHaveClass("size-4", "shrink-0", "bg-no-repeat");
      expect(drawn.figure).toHaveTextContent(/^55$/);
      expect(drawn.figure).toHaveClass("font-semibold", "text-stat-physical");
      expect(drawn.figure).not.toHaveClass("text-gold");
      expect(drawn.words.textContent).toBe("55 dégâts d'attaque");
      // The figure is the only piece in a colour of its own.
      expect(drawn.words.children).toHaveLength(1);

      expect(parts(lethality).figure).toHaveClass("text-stat-lethal");
      expect(parts(lethality).words.textContent).toBe("10 létalité");
    });

    it("cuts the icon out of the sheet of the game client, by its column and its row", () => {
      drawSlots([6691]);

      fireEvent.pointerEnter(slot(6691));

      const [attack, lethality] = [...(tip() as HTMLElement).querySelectorAll("p")].slice(0, 2).map((drawn) => parts(drawn).icon.style);
      // The browser may write the address between quotes.
      expect(attack?.backgroundImage.replace(/"/g, "")).toBe(`url(${statIconsUrl})`);
      expect(lethality?.backgroundImage).toBe(attack?.backgroundImage);
      // Column 0, row 1, then column 4, row 3, in cells of 19.2 px.
      expect(CELL).toBeCloseTo(19.2, 3);
      expectCell(attack, [0, 1]);
      expectCell(lethality, [4, 3]);
      // The sheet, 256 by 512, is scaled so that the drawing of 20 px, not its cell of 24 px, fills the 16 px.
      const [wide, high] = (attack?.backgroundSize ?? "").split(" ").map(parseFloat);
      expect(wide).toBeCloseTo(204.8, 3);
      expect(high).toBeCloseTo(409.6, 3);
      expect(lethality?.backgroundSize).toBe(attack?.backgroundSize);
    });

    it("adds no image to the tip: the icon is a background", () => {
      drawSlots([6691]);

      fireEvent.pointerEnter(slot(6691));

      expect((tip() as HTMLElement).querySelectorAll("img")).toHaveLength(1);
      expect(within(tip() as HTMLElement).queryAllByRole("img")).toHaveLength(0);
    });

    // The last column: the column and the row of the icon in the sheet.
    it.each<[string, string, string, string, readonly [number, number]]>([
      ["+25", " vitesse de déplacement", "25", "text-stat-pale", [4, 0]],
      ["+120", " puissance", "120", "text-stat-magic", [4, 1]],
      ["+300", " PV", "300", "text-stat-health", [4, 2]],
      ["+600", " mana", "600", "text-stat-mana", [0, 0]],
      ["+45", " armure", "45", "text-gold", [0, 2]],
      ["25 %", " de vitesse d'attaque", "25 %", "text-gold", [1, 2]],
      ["10\u00a0%", " d'omnivampirisme", "10 %", "text-stat-lethal", [0, 3]],
    ])("draws %s%s with its own icon and colour", (figure, name, written, ink, at) => {
      const [drawn] = linesOf(line([{ text: figure, tone: "strong" }, { text: name, tone: "plain" }]));

      expect(parts(drawn).figure.textContent).toBe(written);
      expect(parts(drawn).figure).toHaveClass(ink);
      expect(parts(drawn).words.textContent).toBe(`${written}${name}`);
      expectCell(parts(drawn).icon.style, at);
    });

    it.each<[string, GameItem["text"][number], string[][]]>([
      [
        "a statistic the game has no icon here for",
        [{ text: "+10", tone: "strong" }, { text: " réduction des soins", tone: "plain" }],
        [["SPAN", "+10", "text-gold"], ["SPAN", " réduction des soins", ""]],
      ],
      [
        "a sentence that opens with a figure",
        [{ text: "20", tone: "strong" }, { text: " secondes de récupération.", tone: "plain" }],
        [["SPAN", "20", "text-gold"], ["SPAN", " secondes de récupération.", ""]],
      ],
      ["a figure alone", [{ text: "+55", tone: "strong" }], [["SPAN", "+55", "text-gold"]]],
      ["a name without a figure", [{ text: "armure", tone: "plain" }], [["SPAN", "armure", ""]]],
    ])("leaves %s as it is written, without an icon", (_label, text, pieces) => {
      const [drawn] = linesOf(line(text));

      expect([...(drawn?.children ?? [])].map((piece) => [piece.tagName, piece.textContent, piece.className])).toEqual(pieces);
      expect(drawn?.querySelector("[aria-hidden]")).toBeNull();
      expect(drawn?.querySelector("strong")).toBeNull();
      expect(drawn).not.toHaveClass("flex");
    });

    it("draws each line on its own, a statistic next to one that is not", () => {
      const lines = linesOf({
        name: "Objet",
        gold: 1,
        text: [
          [{ text: "+45", tone: "strong" }, { text: " armure", tone: "plain" }],
          [{ text: "+10", tone: "strong" }, { text: " réduction des soins", tone: "plain" }],
          [{ text: "+300", tone: "strong" }, { text: " PV", tone: "plain" }],
        ],
      });

      expect(lines.map((drawn) => drawn.textContent)).toEqual(["45 armure", "+10 réduction des soins", "300 PV"]);
      expect(lines.map((drawn) => drawn.querySelectorAll("[aria-hidden]").length)).toEqual([1, 0, 1]);
    });
  });

  it("draws the image of the item next to its name, for the eye only", () => {
    drawSlots([6691]);

    fireEvent.pointerEnter(slot(6691));

    const images = [...(tip() as HTMLElement).querySelectorAll("img")];
    expect(images).toHaveLength(1);
    expect(src(images[0] as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/item/6691.png");
    expect(images[0]).toHaveAttribute("alt", "");
  });

  it("shows one tip at a time, the one of the last item the pointer came on", () => {
    drawSlots([6691, 1001]);

    fireEvent.pointerEnter(slot(6691));
    fireEvent.pointerEnter(slot(1001));

    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(tip()).toHaveTextContent("Bottes");
    expect(tip()).not.toHaveTextContent("Draktharr");

    fireEvent.pointerLeave(slot(1001));

    expect(tip()).not.toBeInTheDocument();
  });

  it.each([
    ["an empty slot", 0],
    ["an item Data Dragon does not know", 9999],
  ])("shows nothing for %s", (_label, id) => {
    drawSlots([id]);

    fireEvent.pointerEnter(slot(id));

    expect(tip()).not.toBeInTheDocument();
    expect(() => fireEvent.pointerLeave(slot(id))).not.toThrow();
  });

  it("shows nothing when Data Dragon gave no item at all", () => {
    drawSlots([6691], {});

    fireEvent.pointerEnter(slot(6691));

    expect(tip()).not.toBeInTheDocument();
  });

  describe("what takes the tip away", () => {
    it("takes it away when the page scrolls, wherever it does", () => {
      const { container } = drawSlots([6691]);

      fireEvent.pointerEnter(slot(6691));
      fireEvent.scroll(window);
      expect(tip()).not.toBeInTheDocument();

      // A scroll does not bubble: the one of a block inside the page is still heard.
      fireEvent.pointerEnter(slot(6691));
      expect(tip()).toBeInTheDocument();
      fireEvent.scroll(container);
      expect(tip()).not.toBeInTheDocument();
    });

    it("takes it away when the window changes size", () => {
      drawSlots([6691]);

      fireEvent.pointerEnter(slot(6691));
      fireEvent(window, new Event("resize"));

      expect(tip()).not.toBeInTheDocument();
    });

    it("shows it again when the pointer comes back", () => {
      drawSlots([6691]);

      fireEvent.pointerEnter(slot(6691));
      fireEvent.scroll(window);
      fireEvent.pointerEnter(slot(6691));

      expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");
    });

    it("listens to the window only while a tip is shown", () => {
      const add = jest.spyOn(window, "addEventListener");
      const remove = jest.spyOn(window, "removeEventListener");
      const heard = (spy: jest.SpyInstance) =>
        spy.mock.calls
          .map(([type]) => type as string)
          .filter((type) => ["scroll", "resize", "pointerdown"].includes(type))
          .sort();
      const { unmount } = drawSlots([6691]);
      expect(heard(add)).toEqual([]);

      fireEvent.pointerEnter(slot(6691));
      expect(heard(add)).toEqual(["pointerdown", "resize", "scroll"]);
      expect(heard(remove)).toEqual([]);

      fireEvent.pointerLeave(slot(6691));
      expect(heard(remove)).toEqual(["pointerdown", "resize", "scroll"]);

      // A list that goes away with its tip shown leaves nothing behind.
      fireEvent.pointerEnter(slot(6691));
      unmount();
      expect(heard(remove)).toEqual(["pointerdown", "pointerdown", "resize", "resize", "scroll", "scroll"]);
      // What is taken away is what was set.
      const listeners = (spy: jest.SpyInstance) => spy.mock.calls.filter(([type]) => type === "pointerdown").map(([, listener]) => listener as unknown);
      expect(listeners(remove)).toEqual(listeners(add));
    });

    it("hears no touch once the tip is gone", () => {
      drawSlots([6691]);

      fireEvent.pointerEnter(slot(6691));
      fireEvent.pointerLeave(slot(6691));

      expect(() => fireEvent.pointerDown(document.body)).not.toThrow();
      expect(tip()).not.toBeInTheDocument();
    });

    it("takes it away when its slot goes away, the list staying", () => {
      const list = (ids: number[]) => (
        <TipsProvider items={KNOWN}>
          {ids.map((id) => (
            <ItemSlot key={id} id={id}>
              <i data-testid={`slot-${id}`} />
            </ItemSlot>
          ))}
        </TipsProvider>
      );
      const { rerender } = render(list([6691, 1001]));
      fireEvent.pointerEnter(slot(6691));
      expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");

      // Its match is folded: no pointer ever leaves a slot that is no longer there.
      rerender(list([1001]));

      expect(tip()).not.toBeInTheDocument();
      // The slots left still show theirs.
      fireEvent.pointerEnter(slot(1001));
      expect(tip()).toHaveTextContent("Bottes");
    });
  });

  describe("under a finger", () => {
    // jsdom has no PointerEvent: the kind of pointer is written on the event, where React reads it.
    const touch = "touch";
    const sent = (event: Event, pointerType: string) => Object.defineProperty(event, "pointerType", { value: pointerType });
    const enter = (target: Element, pointerType: string) => fireEvent(target, sent(createEvent.pointerOver(target), pointerType));
    const leave = (target: Element, pointerType: string) => fireEvent(target, sent(createEvent.pointerOut(target), pointerType));
    const down = (target: Element | Window, pointerType: string) => fireEvent(target, sent(createEvent.pointerDown(target), pointerType));

    it("keeps the tip when the finger leaves the item", () => {
      drawSlots([6691]);

      enter(slot(6691), touch);
      leave(slot(6691), touch);

      expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");
    });

    it("takes it away at a touch elsewhere than on an item", () => {
      const { container } = drawSlots([6691]);
      enter(slot(6691), touch);
      leave(slot(6691), touch);

      down(container, touch);

      expect(tip()).not.toBeInTheDocument();
    });

    it.each([
      ["the page", () => document.body],
      ["the document", () => document.documentElement],
    ])("takes it away at a touch on %s", (_label, target) => {
      drawSlots([6691]);
      enter(slot(6691), touch);

      down(target(), touch);

      expect(tip()).not.toBeInTheDocument();
    });

    it("takes it away at a touch on the window itself, which is no element", () => {
      drawSlots([6691]);
      enter(slot(6691), touch);

      down(window, touch);

      expect(tip()).not.toBeInTheDocument();
    });

    it("keeps it at a touch on an item: its own slot, what the slot holds, or another slot", () => {
      drawSlots([6691, 1001]);
      enter(slot(6691), touch);
      leave(slot(6691), touch);

      down(slot(6691), touch);
      expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");

      down(screen.getByTestId("slot-6691"), touch);
      expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");

      // The touch on another item does not close: the pointer coming on it shows its own tip.
      down(slot(1001), touch);
      expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");
      enter(slot(1001), touch);
      expect(screen.getAllByRole("tooltip")).toHaveLength(1);
      expect(tip()).toHaveTextContent("Bottes");
    });

    it("marks each slot as one, empty or not", () => {
      drawSlots([6691, 0]);
      expect(slot(6691)).toHaveAttribute("data-tip-slot");
      expect(slot(0)).toHaveAttribute("data-tip-slot");
    });

    it.each([["mouse"], ["pen"]])("takes the tip away when a pointer of the kind %s leaves the item", (pointerType) => {
      drawSlots([6691]);

      enter(slot(6691), pointerType);
      expect(tip()).toBeInTheDocument();
      leave(slot(6691), pointerType);

      expect(tip()).not.toBeInTheDocument();
    });

    it("takes away with the mouse the tip a finger left", () => {
      drawSlots([6691]);
      enter(slot(6691), touch);
      leave(slot(6691), touch);

      enter(slot(6691), "mouse");
      leave(slot(6691), "mouse");

      expect(tip()).not.toBeInTheDocument();
    });
  });

  describe("place of the tip", () => {
    // The window of jsdom: 1024 by 768. It lays nothing out: the height of the card is given here.
    const measured = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
    const narrow = window.innerWidth;
    const low = window.innerHeight;
    let height = 0;
    /** How the card stood each time it was measured. */
    let seen: string[] = [];

    beforeEach(() => {
      height = 200;
      seen = [];
      Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
        configurable: true,
        get(this: HTMLElement) {
          if (this.getAttribute("role") === "tooltip") seen.push(this.style.visibility);
          return height;
        },
      });
    });

    afterEach(() => {
      if (measured) Object.defineProperty(HTMLElement.prototype, "offsetHeight", measured);
      window.innerWidth = narrow;
      window.innerHeight = low;
    });

    const placed = () => {
      const { left, width, top, bottom, visibility } = (tip() as HTMLElement).style;
      return { left, width, top, bottom, visibility };
    };

    it("sets it above its item when it fits there, centred on it", () => {
      expect([window.innerWidth, window.innerHeight]).toEqual([1024, 768]);
      drawSlots([6691]);
      place(slot(6691), 500, 600);

      fireEvent.pointerEnter(slot(6691));

      // 288 wide around the middle of the item, its foot 8 px over the item: 600 - 8 - 200.
      expect(placed()).toEqual({ left: "370px", width: "288px", top: "392px", bottom: "", visibility: "" });
    });

    it("sets it under its item when it does not fit above", () => {
      drawSlots([6691]);
      place(slot(6691), 500, 100);

      fireEvent.pointerEnter(slot(6691));

      // 8 px under the foot of the item: 100 + 28 + 8.
      expect(placed()).toEqual({ left: "370px", width: "288px", top: "136px", bottom: "", visibility: "" });
    });

    it.each([
      // 216 - 8 - 200 leaves the 8 px of the edge; one less does not.
      ["above, against the edge, an item it just fits over", 216, "8px"],
      ["under an item it misses by one pixel", 215, `${215 + 28 + 8}px`],
    ])("sets it %s", (_label, at, top) => {
      drawSlots([6691]);
      place(slot(6691), 500, at);

      fireEvent.pointerEnter(slot(6691));

      expect(placed().top).toBe(top);
    });

    it.each([
      // Neither above (600 - 8 - 700) nor under (636 + 700): the foot of the window holds it.
      ["a card that fits on neither side", 700, 600, `${768 - 700 - 8}px`],
      ["a card under an item at the foot of the window", 200, 150, "186px"],
      ["a card under an item lower than it can go", 400, 380, `${768 - 400 - 8}px`],
      ["a card taller than the window", 800, 600, "8px"],
      ["a card as tall as the window", 768, 10, "8px"],
    ])("keeps %s inside the window", (_label, tall, at, top) => {
      height = tall;
      drawSlots([6691]);
      place(slot(6691), 500, at);

      fireEvent.pointerEnter(slot(6691));

      expect(placed().top).toBe(top);
    });

    it("goes by the height of the window as it is", () => {
      window.innerHeight = 400;
      drawSlots([6691]);
      place(slot(6691), 500, 190);

      fireEvent.pointerEnter(slot(6691));

      // Under its item it would end at 426: 400 - 200 - 8.
      expect(placed().top).toBe("192px");
    });

    it("is hidden while it is measured, and shown once placed", () => {
      drawSlots([6691]);
      place(slot(6691), 500, 600);

      fireEvent.pointerEnter(slot(6691));

      expect(seen).toEqual(["hidden"]);
      expect(tip()).toBeVisible();
      expect(placed().visibility).toBe("");
    });

    it("places it again for the next item, by the height of its own card", () => {
      drawSlots([6691, 1001]);
      place(slot(6691), 500, 600);
      place(slot(1001), 100, 300);

      fireEvent.pointerEnter(slot(6691));
      expect(placed()).toMatchObject({ left: "370px", top: "392px" });

      height = 60;
      fireEvent.pointerEnter(slot(1001));

      // 100 + 14 - 144 would leave the window: the left edge holds it. Above: 300 - 8 - 60.
      expect(placed()).toMatchObject({ left: "8px", top: "232px", visibility: "" });
    });

    it.each([
      // 288 at most, and never wider than the window less 8 px on each side.
      ["a window of 300", 300, 150, "284px", "8px"],
      ["a window of 320", 320, 0, "288px", "8px"],
      ["a window of 320, the item at its right edge", 320, 290, "288px", "24px"],
      ["a window of 200", 200, 60, "184px", "8px"],
    ])("is never wider than %s", (_label, wide, at, width, left) => {
      window.innerWidth = wide;
      drawSlots([6691]);
      place(slot(6691), at, 600);

      fireEvent.pointerEnter(slot(6691));

      expect(placed()).toMatchObject({ width, left });
    });

    it.each([
      ["the left edge", 2, "8px"],
      ["the right edge", 1010, `${1024 - 288 - 8}px`],
    ])("keeps it inside the window for an item at %s", (_label, at, left) => {
      expect(window.innerWidth).toBe(1024);
      drawSlots([6691]);
      place(slot(6691), at, 100);

      fireEvent.pointerEnter(slot(6691));

      expect((tip() as HTMLElement).style.left).toBe(left);
    });
  });

  describe("text of an item that is not of the game", () => {
    const hostile: GameItem = {
      name: "<img src=x onerror=alert(1)>",
      gold: 1,
      text: readItemText("<script>alert(1)</script><br><img src=x onerror=alert(2)>après<br>&lt;script&gt;alert(3)&lt;/script&gt;<br><a href='javascript:alert(4)'>clic</a>"),
    };

    it("writes it as text: nothing of it becomes an element of the page", () => {
      drawSlots([1], { 1: hostile });

      fireEvent.pointerEnter(slot(1));

      const shown = tip() as HTMLElement;
      expect(shown.querySelector("script, a, iframe, [onerror], [href]")).toBeNull();
      // The one image is the one of the item, from Data Dragon.
      expect([...shown.querySelectorAll("img")].map(src)).toEqual([expect.stringContaining("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/item/1.png")]);
      expect(within(shown).getByText("<img src=x onerror=alert(1)>").tagName).toBe("STRONG");
      expect([...shown.querySelectorAll("p")].map((line) => line.textContent)).toEqual(["alert(1)", "après", "<script>alert(3)</script>", "clic"]);
      // Elements of the tip only: the lines, and their pieces.
      expect(new Set([...shown.querySelectorAll("*")].map((element) => element.tagName))).toEqual(new Set(["DIV", "IMG", "STRONG", "SPAN", "P"]));
    });
  });
});

describe("TipSlot of a spell or a rune", () => {
  const FLASH = { name: "Saut éclair", image: "SummonerFlash.png" };
  const ELECTROCUTE = { name: "Électrocution", image: "perk-images/Styles/Domination/Electrocute/Electrocute.png" };
  const SORCERY = { name: "Sorcellerie", image: "perk-images/Styles/7202_Sorcery.png" };
  const draw = (size: "row" | "detail" = "row") =>
    render(
      <TipsProvider items={KNOWN}>
        <GameIconSlot kind="spell" icon={FLASH} version={VERSION} size={size} />
        <GameIconSlot kind="keystone" icon={ELECTROCUTE} version={VERSION} size={size} />
        <GameIconSlot kind="tree" icon={SORCERY} version={VERSION} size={size} />
        <GameIconSlot kind="spell" icon={null} version={VERSION} size={size} />
        <ItemSlot id={6691}>
          <i data-testid="slot-6691" />
        </ItemSlot>
      </TipsProvider>,
    );
  const slotOf = (name: string) => screen.getByRole("img", { name }).parentElement as HTMLElement;
  const sent = (event: Event) => Object.defineProperty(event, "pointerType", { value: "touch" });
  const touch = (target: Element) => {
    fireEvent(target, sent(createEvent.pointerOver(target)));
    fireEvent(target, sent(createEvent.pointerOut(target)));
  };

  it("names each image for a screen reader, without a `title`", () => {
    draw();

    expect(screen.getAllByRole("img").map((image) => [image.getAttribute("alt"), image.getAttribute("title")])).toEqual([
      ["Saut éclair", null],
      ["Électrocution", null],
      ["Sorcellerie", null],
    ]);
  });

  it.each([
    ["a spell", "Saut éclair", "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/spell/SummonerFlash.png"],
    ["a keystone", "Électrocution", "https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/Domination/Electrocute/Electrocute.png"],
    ["a rune tree", "Sorcellerie", "https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/7202_Sorcery.png"],
  ])("shows the tip of %s while the pointer is on it: its image and its name, no price, no text", (_label, name, image) => {
    draw();

    fireEvent.pointerEnter(slotOf(name));

    const shown = tip() as HTMLElement;
    expect(shown.textContent).toBe(name);
    expect(within(shown).getByText(name).tagName).toBe("STRONG");
    expect(shown.querySelector("p")).toBeNull();
    expect(shown.querySelector(".text-gold")).toBeNull();
    const images = [...shown.querySelectorAll("img")];
    expect(images.map(src)).toEqual([expect.stringContaining(image)]);
    // For the eye only: the name is written next to it.
    expect(images[0]).toHaveAttribute("alt", "");

    fireEvent.pointerLeave(slotOf(name));

    expect(tip()).not.toBeInTheDocument();
  });

  it.each([["Saut éclair"], ["Électrocution"], ["Sorcellerie"]])("opens the tip of %s at a touch, keeps it when the finger lifts, and closes it at a touch elsewhere", (name) => {
    const { container } = draw();

    touch(slotOf(name));
    expect(tip()).toHaveTextContent(name);

    // A touch on its own slot does not close it.
    fireEvent(slotOf(name), sent(createEvent.pointerDown(slotOf(name))));
    expect(tip()).toHaveTextContent(name);

    fireEvent(container, sent(createEvent.pointerDown(container)));
    expect(tip()).not.toBeInTheDocument();
  });

  it("shares the one tip with the items: the last slot touched has it", () => {
    draw();

    touch(slotOf("Saut éclair"));
    touch(slot(6691));

    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");
    expect(tip()).toHaveTextContent(/3\s000 or/);

    touch(slotOf("Électrocution"));

    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(tip()?.textContent).toBe("Électrocution");
  });

  it("keeps an empty slot, as large as the others, that shows no tip", () => {
    const { container } = draw();
    const slots = [...container.querySelectorAll<HTMLElement>("[data-tip-slot].size-7")];
    expect(slots).toHaveLength(4);
    const empty = slots[3] as HTMLElement;
    expect(empty).toBeEmptyDOMElement();

    fireEvent.pointerEnter(empty);

    expect(tip()).not.toBeInTheDocument();
  });

  it("draws a spell in a square with round corners and a rune in a circle, at the size asked for", () => {
    const { unmount } = draw("row");
    expect(slotOf("Saut éclair")).toHaveClass("size-7", "rounded-md");
    expect(slotOf("Électrocution")).toHaveClass("size-7", "rounded-full");
    expect(screen.getByRole("img", { name: "Saut éclair" })).toHaveAttribute("width", "28");
    // The emblem of a tree fills its file: a little room keeps it the size of a keystone.
    expect(screen.getByRole("img", { name: "Sorcellerie" })).toHaveClass("p-1");
    expect(screen.getByRole("img", { name: "Électrocution" })).not.toHaveClass("p-1");
    unmount();

    draw("detail");
    expect(slotOf("Saut éclair")).toHaveClass("size-3.5", "rounded");
    expect(slotOf("Sorcellerie")).toHaveClass("size-3.5", "rounded-full");
    expect(screen.getByRole("img", { name: "Sorcellerie" })).toHaveAttribute("width", "14");
    expect(screen.getByRole("img", { name: "Sorcellerie" })).not.toHaveClass("p-1");
  });

  it("draws the image without a tip outside a list of matches, without an error", () => {
    render(<GameIconSlot kind="spell" icon={FLASH} version={VERSION} size="row" />);

    expect(() => {
      fireEvent.pointerEnter(slotOf("Saut éclair"));
      fireEvent.pointerLeave(slotOf("Saut éclair"));
    }).not.toThrow();
    expect(tip()).not.toBeInTheDocument();
  });
});

describe("useTips", () => {
  function Probe({ id }: { id: number }) {
    const tips = useTips();
    return <output>{tips === null ? "aucune liste" : (tips.item(id)?.name ?? "inconnu")}</output>;
  }

  it("is nothing outside a list of matches", () => {
    render(<Probe id={6691} />);

    expect(screen.getByRole("status")).toHaveTextContent("aucune liste");
  });

  it("finds in a list what Data Dragon says of an item, and nothing of one it does not know", () => {
    render(
      <TipsProvider items={KNOWN}>
        <Probe id={6691} />
        <Probe id={0} />
        <Probe id={9999} />
      </TipsProvider>,
    );

    expect(screen.getAllByRole("status").map((probe) => probe.textContent)).toEqual(["Lame du crépuscule de Draktharr", "inconnu", "inconnu"]);
  });
});

describe("outside a list of matches", () => {
  it("draws a slot that shows no tip, without an error", () => {
    render(
      <ItemSlot id={6691} className="size-7">
        <i data-testid="slot-6691" />
      </ItemSlot>,
    );

    expect(slot(6691)).toHaveClass("size-7");
    expect(() => {
      fireEvent.pointerEnter(slot(6691));
      fireEvent.pointerLeave(slot(6691));
    }).not.toThrow();
    expect(tip()).not.toBeInTheDocument();
  });

  it("draws the items without a tip, without an error", () => {
    const { container } = render(<Items version={VERSION} items={[6691, 1001, 0, 0, 0, 0, 3363]} size="row" />);

    const images = [...container.querySelectorAll("img")];
    expect(images).toHaveLength(3);
    for (const image of images) {
      fireEvent.pointerEnter(image.parentElement as HTMLElement);
      expect(tip()).not.toBeInTheDocument();
      fireEvent.pointerLeave(image.parentElement as HTMLElement);
    }
  });
});

describe("Items in a list of matches", () => {
  const draw = (items: number[]) => {
    const { container } = render(
      <TipsProvider items={KNOWN}>
        <Items version={VERSION} items={items} size="row" />
      </TipsProvider>,
    );
    const root = container.firstElementChild as HTMLElement;
    const grid = root.firstElementChild as HTMLElement;
    return { root, slots: [...grid.children, ...[...root.children].slice(1)] as HTMLElement[] };
  };

  it("shows the tip of the item under the pointer, in the grid and for the trinket", () => {
    const { slots } = draw([6691, 1001, 0, 0, 0, 0, 3363]);
    expect(slots).toHaveLength(7);

    fireEvent.pointerEnter(slots[0] as HTMLElement);
    expect(tip()).toHaveTextContent("Lame du crépuscule de Draktharr");

    fireEvent.pointerLeave(slots[0] as HTMLElement);
    fireEvent.pointerEnter(slots[1] as HTMLElement);
    expect(tip()).toHaveTextContent("Bottes");

    fireEvent.pointerLeave(slots[1] as HTMLElement);
    fireEvent.pointerEnter(slots[6] as HTMLElement);
    expect(tip()).toHaveTextContent("Altération longue-vue");

    fireEvent.pointerLeave(slots[6] as HTMLElement);
    expect(tip()).not.toBeInTheDocument();
  });

  it("shows nothing for an empty slot, nor for an item Data Dragon does not know", () => {
    const { slots } = draw([9999, 0, 0, 0, 0, 0, 0]);

    for (const one of slots) {
      fireEvent.pointerEnter(one);
      expect(tip()).not.toBeInTheDocument();
    }
  });

  it("draws the tip outside the items, at the end of the list", () => {
    const { root, slots } = draw([6691, 0, 0, 0, 0, 0, 3363]);

    fireEvent.pointerEnter(slots[0] as HTMLElement);

    // A row cuts what overflows it: the tip is not one of its children.
    expect(root).not.toContainElement(tip());
    expect(root.nextElementSibling).toBe(tip());
  });
});
