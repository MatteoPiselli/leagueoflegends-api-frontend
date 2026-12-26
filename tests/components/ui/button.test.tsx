import { fireEvent, render, screen } from "@testing-library/react";
import { Button, buttonClasses } from "@/components/ui/button";

describe("Button", () => {
  it("is a plain button by default, so it never submits a form by accident", () => {
    render(<Button>Rechercher</Button>);

    expect(screen.getByRole("button", { name: "Rechercher" })).toHaveAttribute("type", "button");
  });

  it("calls onClick, and not when disabled", () => {
    const onClick = jest.fn();
    const { rerender } = render(<Button onClick={onClick}>Mettre à jour</Button>);

    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Mettre à jour
      </Button>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("keeps the caller's classes", () => {
    render(<Button className="w-full">Rechercher</Button>);

    expect(screen.getByRole("button")).toHaveClass("w-full");
  });

  it("gives a link the same look as a button", () => {
    render(
      <>
        <a href="/connexion" className={buttonClasses({ variant: "secondary" })}>
          Se connecter
        </a>
        <Button variant="secondary">Rechercher</Button>
      </>,
    );

    const link = screen.getByRole("link", { name: "Se connecter" });
    expect(link.className).toBe(screen.getByRole("button", { name: "Rechercher" }).className);
    expect(link).toHaveClass("inline-flex", "rounded-xl", "font-semibold", "border-line-strong", "bg-surface", "h-11");
  });

  it("is the primary button of 44 px unless asked otherwise", () => {
    render(<Button>Rechercher</Button>);

    expect(screen.getByRole("button")).toHaveClass("bg-brand", "text-white", "h-11", "px-4", "text-sm");
    // The same look for an element that asks for nothing.
    expect(buttonClasses()).toBe(screen.getByRole("button").className);
    expect(buttonClasses({})).toBe(buttonClasses());
  });

  it.each([
    ["primary", "bg-brand", "bg-discord"],
    ["secondary", "bg-surface", "bg-brand"],
    ["ghost", "text-ink-secondary", "bg-brand"],
    ["discord", "bg-discord", "bg-brand"],
  ] as const)("draws the %s variant in its own colours", (variant, own, other) => {
    render(<Button variant={variant}>Rechercher</Button>);

    expect(screen.getByRole("button")).toHaveClass(own);
    expect(screen.getByRole("button")).not.toHaveClass(other);
  });

  it.each([
    ["md", "h-11"],
    ["lg", "h-13"],
    ["xl", "h-15"],
  ] as const)("keeps the 44 px of a finger at the %s size, which is %s tall", (size, height) => {
    render(<Button size={size}>Rechercher</Button>);

    expect(screen.getByRole("button")).toHaveClass(height);
  });

  it("submits a form when asked to", () => {
    render(<Button type="submit">Rechercher</Button>);

    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });
});
