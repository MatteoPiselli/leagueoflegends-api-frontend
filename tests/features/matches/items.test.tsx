import { render } from "@testing-library/react";
import { Items } from "@/features/matches/components/items";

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

  it("draws nothing for the eye to read aloud: Data Dragon gives no name here", () => {
    const { root } = draw([3089, 3020, 0, 0, 0, 0, 3363]);

    expect(root).toHaveAttribute("aria-hidden", "true");
    expect([...root.querySelectorAll("img")].map((image) => image.getAttribute("alt"))).toEqual(["", "", ""]);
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
