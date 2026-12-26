import { render, screen } from "@testing-library/react";
import { useLinkStatus } from "next/link";
import { MoreLink } from "@/features/matches/components/more-link";
import { fr } from "@/lib/i18n/fr";

// The status of a link only changes during a navigation, which jsdom never makes.
jest.mock("next/link", () => {
  const actual = jest.requireActual<typeof import("next/link")>("next/link");
  return { __esModule: true, ...actual, default: actual.default, useLinkStatus: jest.fn() };
});

const status = jest.mocked(useLinkStatus);
const HREF = "/summoner/Kazuya-EUW?file=flex&matchs=40";

beforeEach(() => {
  status.mockReset().mockReturnValue({ pending: false });
});

describe("MoreLink", () => {
  it("offers a longer list at the address it is given, as wide as the list and tall enough for a finger", () => {
    render(<MoreLink href={HREF} />);

    const link = screen.getByRole("link", { name: fr.profile.matches.more });
    expect(link).toHaveAttribute("href", HREF);
    expect(link).toHaveClass("w-full", "h-11");
  });

  it("says that the matches are loading while the longer list is on its way, and offers them again after", () => {
    status.mockReturnValue({ pending: true });
    const { rerender } = render(<MoreLink href={HREF} />);

    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName(fr.profile.matches.moreLoading);
    expect(link).not.toHaveTextContent(fr.profile.matches.more);
    // Still the same link: a second click asks for the same list.
    expect(link).toHaveAttribute("href", HREF);

    status.mockReturnValue({ pending: false });
    rerender(<MoreLink href={HREF} />);

    expect(screen.getByRole("link")).toHaveAccessibleName(fr.profile.matches.more);
  });
});
