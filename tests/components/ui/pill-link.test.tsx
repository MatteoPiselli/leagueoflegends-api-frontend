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
