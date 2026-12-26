import { render, screen } from "@testing-library/react";
import { useLinkStatus } from "next/link";
import { PendingLabel, PillLink } from "@/components/ui/pill-link";

// The status of a link only changes during a navigation, which jsdom never makes.
jest.mock("next/link", () => {
  const actual = jest.requireActual<typeof import("next/link")>("next/link");
  return { __esModule: true, ...actual, default: actual.default, useLinkStatus: jest.fn() };
});

const status = jest.mocked(useLinkStatus);
const pill = (active = false) => (
  <PillLink href="/?ligue=lck" active={active}>
    LCK
  </PillLink>
);

beforeEach(() => {
  status.mockReset().mockReturnValue({ pending: false });
});

afterEach(() => jest.restoreAllMocks());

/** jsdom lays nothing out: the right edge of a pill and of the line it scrolls in are given here. */
const laidOut = (pillRight: number, lineRight: number) =>
  jest.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return { right: this.tagName === "A" ? pillRight : lineRight } as DOMRect;
  });
const inLine = (active: boolean) =>
  render(
    <ul>
      <li>{pill(active)}</li>
    </ul>,
  ).container.querySelector("ul") as HTMLUListElement;

describe("PillLink", () => {
  it("links to the choice, and says which one the page shows", () => {
    const { rerender } = render(pill());

    const link = screen.getByRole("link", { name: "LCK" });
    expect(link).toHaveAttribute("href", "/?ligue=lck");
    expect(link).not.toHaveAttribute("aria-current");
    // 44 px tall for a finger.
    expect(link).toHaveClass("h-11");

    rerender(pill(true));

    expect(screen.getByRole("link", { name: "LCK" })).toHaveAttribute("aria-current", "true");
  });

  it("is not busy while nothing loads", () => {
    render(pill());

    expect(screen.getByRole("link", { name: "LCK" })).not.toHaveAttribute("aria-busy");
    expect(screen.getByText("LCK")).not.toHaveClass("animate-pulse");
  });

  it("says it is busy while the page it leads to loads, and no longer once it is there", () => {
    status.mockReturnValue({ pending: true });
    const { rerender } = render(pill());

    const link = screen.getByRole("link", { name: "LCK" });
    expect(link).toHaveAttribute("aria-busy", "true");
    // Its words pulse for the eye, and stay still for who asked for less motion.
    expect(screen.getByText("LCK")).toHaveClass("animate-pulse", "motion-reduce:animate-none");

    status.mockReturnValue({ pending: false });
    rerender(pill());

    expect(link).not.toHaveAttribute("aria-busy");
    expect(screen.getByText("LCK")).not.toHaveClass("animate-pulse");
  });
});

describe("PillLink in a line that scrolls sideways", () => {
  it("brings the chosen pill into view when the line cuts it, with a little room after it", () => {
    laidOut(420, 320);

    // 100 px past the edge of the line, and 16 px of room.
    expect(inLine(true).scrollLeft).toBe(116);
  });

  it.each([
    ["ends where the line ends", 320],
    ["is already in view", 200],
  ])("leaves the line where it is when the chosen pill %s", (_what, pillRight) => {
    laidOut(pillRight, 320);

    expect(inLine(true).scrollLeft).toBe(0);
  });

  it("does not move the line for a pill that is not the chosen one", () => {
    const measured = laidOut(420, 320);

    expect(inLine(false).scrollLeft).toBe(0);
    expect(measured).not.toHaveBeenCalled();
  });

  it("draws the chosen pill outside a list without an error", () => {
    const measured = laidOut(420, 320);

    expect(() => render(pill(true))).not.toThrow();
    expect(measured).not.toHaveBeenCalled();
  });
});

describe("PendingLabel", () => {
  it("marks as busy the link it is written in, whatever draws that link", () => {
    status.mockReturnValue({ pending: true });
    render(
      <>
        <a href="/a">
          <PendingLabel>Matchs</PendingLabel>
        </a>
        <a href="/b">Champions</a>
      </>,
    );

    expect(screen.getByRole("link", { name: "Matchs" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("link", { name: "Champions" })).not.toHaveAttribute("aria-busy");
  });

  it("draws its words without an error outside a link", () => {
    status.mockReturnValue({ pending: true });

    expect(() => render(<PendingLabel>Seul</PendingLabel>)).not.toThrow();
    expect(screen.getByText("Seul")).toBeInTheDocument();
  });
});
