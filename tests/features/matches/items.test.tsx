import { render, screen } from "@testing-library/react";
import { ItemTipsProvider } from "@/features/matches/components/item-tips";
import { Items } from "@/features/matches/components/items";
import type { GameItem } from "@/lib/ddragon";

const VERSION = "16.24.1";
const src = (img: Element) => decodeURIComponent(img.getAttribute("src") ?? "");
/** The id of the item drawn in a slot, or nothing for an empty slot. */
const itemOf = (slot: Element) => {
  const image = slot.querySelector("img");
  return image ? (/item\/(\d+)\.png/.exec(src(image))?.[1] ?? "?") : null;
};
const draw = (items: number[], size: "row" | "detail" = "row", className?: string) => {
  const { container } = render(<Items version={VERSION} items={items} size={size} className={className} />);
  const root = container.firstElementChild as HTMLElement;
  const grid = root.firstElementChild as HTMLElement;
  return { root, grid, trinket: root.children[1] ?? null };
};

describe("Items", () => {
  it("draws the six items in a grid of three columns, two rows of three", () => {
    const { grid } = draw([3089, 3020, 3157, 3135, 3165, 3102, 3363]);

    expect(grid).toHaveClass("grid", "grid-cols-3");
    // In the order of the match: the first three on the first row.
    expect([...grid.children].map(itemOf)).toEqual(["3089", "3020", "3157", "3135", "3165", "3102"]);
  });

  it("sets the trinket, the last slot, apart on the right of the grid", () => {
    const { root, grid, trinket } = draw([3089, 3020, 3157, 3135, 3165, 3102, 3363]);

    expect(root.children).toHaveLength(2);
    expect(root.firstElementChild).toBe(grid);
    expect(trinket).not.toBeNull();
    expect(grid).not.toContainElement(trinket as HTMLElement);
    expect(itemOf(trinket as Element)).toBe("3363");
    // Next to the two rows, halfway up.
    expect(root).toHaveClass("flex", "items-center");
  });

  it("keeps an empty slot at its place, in the grid and for the trinket", () => {
    const { grid, trinket } = draw([3089, 0, 0, 3135, 0, 0, 0]);

    expect([...grid.children].map(itemOf)).toEqual(["3089", null, null, "3135", null, null]);
    expect(trinket).not.toBeNull();
    expect(itemOf(trinket as Element)).toBeNull();
    // An empty slot is as large as a full one.
    expect(grid.children[1]?.className).toBe(grid.children[0]?.className);
    expect(trinket?.className).toBe(grid.children[0]?.className);
  });

  it("draws images without a name outside a list of matches: nothing there knows the items", () => {
    const { root } = draw([3089, 3020, 0, 0, 0, 0, 3363]);

    expect([...root.querySelectorAll("img")].map((image) => image.getAttribute("alt"))).toEqual(["", "", ""]);
    expect(screen.queryAllByRole("img")).toHaveLength(0);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("is not hidden from a screen reader, which reads the names of the items", () => {
    const { root } = draw([3089, 3020, 0, 0, 0, 0, 3363]);

    expect(root).not.toHaveAttribute("aria-hidden");
    expect(root.querySelector("[aria-hidden]")).toBeNull();
  });

  describe("in a list of matches", () => {
    const item = (name: string): GameItem => ({ name, gold: 3000, text: [] });
    const known = { 3089: item("Coiffe de Rabadon"), 3020: item("Chaussures de sorcier"), 3363: item("Altération longue-vue") };
    const drawIn = (items: number[], table: Record<number, GameItem> = known) =>
      render(
        <ItemTipsProvider version={VERSION} items={table}>
          <Items version={VERSION} items={items} size="row" />
        </ItemTipsProvider>,
      ).container.firstElementChild as HTMLElement;
    const alts = (root: HTMLElement) => [...root.querySelectorAll("img")].map((image) => image.getAttribute("alt"));

    it("names each image after its item in French, the trinket too", () => {
      const root = drawIn([3089, 3020, 0, 0, 0, 0, 3363]);

      expect(alts(root)).toEqual(["Coiffe de Rabadon", "Chaussures de sorcier", "Altération longue-vue"]);
      expect(screen.getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual(["Coiffe de Rabadon", "Chaussures de sorcier", "Altération longue-vue"]);
      expect(root).not.toHaveAttribute("aria-hidden");
    });

    it("leaves without a name the image of an item Data Dragon does not know", () => {
      const root = drawIn([3089, 9999, 0, 0, 0, 0, 3364]);

      expect(alts(root)).toEqual(["Coiffe de Rabadon", "", ""]);
      expect([...root.querySelectorAll("img")].map((image) => /item\/(\d+)\.png/.exec(src(image))?.[1])).toEqual(["3089", "9999", "3364"]);
    });

    it("names the same item the same way in every slot it sits in", () => {
      expect(alts(drawIn([3089, 3089, 0, 0, 0, 0, 3089]))).toEqual(["Coiffe de Rabadon", "Coiffe de Rabadon", "Coiffe de Rabadon"]);
    });

    it("draws the images without a name when Data Dragon gave no item", () => {
      const root = drawIn([3089, 3020, 0, 0, 0, 0, 3363], {});

      expect(alts(root)).toEqual(["", "", ""]);
    });

    it("draws the same slots as outside a list", () => {
      const inside = drawIn([3089, 0, 0, 3135, 0, 0, 3363]);
      const outside = draw([3089, 0, 0, 3135, 0, 0, 3363]).root;

      expect([...inside.querySelectorAll("span")].map((slot) => [slot.className, itemOf(slot)])).toEqual([...outside.querySelectorAll("span")].map((slot) => [slot.className, itemOf(slot)]));
      expect(inside.className).toBe(outside.className);
    });
  });

  it("draws the items of Data Dragon in the size asked for", () => {
    const row = draw([3089, 0, 0, 0, 0, 0, 3363], "row");
    expect(src(row.grid.querySelector("img") as Element)).toContain("https://ddragon.leagueoflegends.com/cdn/16.24.1/img/item/3089.png");
    expect([...row.root.querySelectorAll("img")].map((image) => image.getAttribute("width"))).toEqual(["28", "28"]);

    const detail = draw([3089, 0, 0, 0, 0, 0, 3363], "detail");
    expect([...detail.root.querySelectorAll("img")].map((image) => image.getAttribute("width"))).toEqual(["22", "22"]);
  });

  it("takes the classes of where it is drawn", () => {
    expect(draw([3089, 0, 0, 0, 0, 0, 3363], "row", "flex-1").root).toHaveClass("flex-1");
  });

  it("draws the last slot apart whatever the number of slots, and nothing without one", () => {
    const short = draw([3089, 3363]);
    expect([...short.grid.children].map(itemOf)).toEqual(["3089"]);
    expect(itemOf(short.trinket as Element)).toBe("3363");

    const alone = draw([3363]);
    expect(alone.grid.children).toHaveLength(0);
    expect(itemOf(alone.trinket as Element)).toBe("3363");

    const none = draw([]);
    expect(none.grid.children).toHaveLength(0);
    expect(none.trinket).toBeNull();
  });
});
