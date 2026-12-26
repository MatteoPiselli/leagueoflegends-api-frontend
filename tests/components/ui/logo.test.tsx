import { render, screen } from "@testing-library/react";
import { Logo } from "@/components/ui/logo";
import { fr } from "@/lib/i18n/fr";

describe("Logo", () => {
  it("shows the wordmark next to a decorative emblem", () => {
    const { container } = render(<Logo height={80} />);

    expect(container).toHaveTextContent("SummonerFinder.gg");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("line")).toBeInTheDocument();
  });

  it("names the emblem when it stands alone", () => {
    render(<Logo height={40} wordmark={false} />);

    expect(screen.getByRole("img", { name: fr.app.name })).toBeInTheDocument();
  });

  it("can keep the wordmark for screens of 640 px and more, the emblem then carrying the name", () => {
    const { container } = render(<Logo height={36} wordmark="sm" />);

    expect(screen.getByRole("img", { name: fr.app.name })).toBe(container.querySelector("svg"));
    const words = screen.getByText("Finder").parentElement;
    expect(words).toHaveClass("max-sm:hidden");
    // Said once: the words are for the eye when the emblem is named.
    expect(words).toHaveAttribute("aria-hidden", "true");
  });

  it("leaves the wordmark on every screen unless asked otherwise", () => {
    render(<Logo height={36} />);

    const words = screen.getByText("Finder").parentElement;
    expect(words).not.toHaveClass("max-sm:hidden");
    expect(words).not.toHaveAttribute("aria-hidden");
  });

  it("drops the wordmark and the fold under 32 px", () => {
    const { container } = render(<Logo height={24} />);

    expect(screen.getByRole("img", { name: fr.app.name })).toBeInTheDocument();
    expect(container).not.toHaveTextContent("Finder");
    expect(container.querySelector("line")).not.toBeInTheDocument();
  });

  it("gives each instance its own gradient ids", () => {
    const { container } = render(
      <>
        <Logo />
        <Logo />
      </>,
    );
    const ids = [...container.querySelectorAll("linearGradient")].map((gradient) => gradient.id);

    expect(new Set(ids).size).toBe(4);
  });
});
