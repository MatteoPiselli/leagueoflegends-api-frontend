import { render } from "@testing-library/react";
import { Avatar } from "@/features/admin/components/avatar";

const AVATAR = "https://cdn.discordapp.com/avatars/223456789012345678/abc.png";
const draw = (name: string, url: string | null) => render(<Avatar name={name} url={url} />).container.firstElementChild as HTMLElement;

describe("Avatar", () => {
  it("draws the Discord avatar, for the eye only: the name is written next to it", () => {
    const image = draw("yasuo", AVATAR);

    expect(image.tagName).toBe("IMG");
    expect(decodeURIComponent(image.getAttribute("src") ?? "")).toContain(AVATAR);
    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("width", "40");
    expect(image).toHaveClass("size-10", "rounded-full");
  });

  it.each([
    ["yasuo", "Y"],
    ["Ahri", "A"],
    ["élise", "É"],
    ["9lives", "9"],
    // A letter outside the basic plane is one letter, not half of one.
    ["𝒻izz", "𝒻"],
    ["🦊 ahri", "🦊"],
  ])("shows the first letter of %s, in capitals, without an avatar: %s", (name, initial) => {
    const badge = draw(name, null);

    expect(badge.tagName).toBe("SPAN");
    expect(badge.textContent).toBe(initial);
    expect(badge).toHaveAttribute("aria-hidden", "true");
    // As large and as round as the image it stands for.
    expect(badge).toHaveClass("size-10", "rounded-full");
    expect(badge.querySelector("img")).toBeNull();
  });

  it("shows a question mark for someone without a name", () => {
    expect(draw("", null).textContent).toBe("?");
  });

  it("takes an empty address for no avatar", () => {
    const badge = draw("yasuo", "");

    expect(badge.tagName).toBe("SPAN");
    expect(badge.textContent).toBe("Y");
  });
});
