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
      <a href="/connexion" className={buttonClasses({ variant: "secondary" })}>
        Se connecter
      </a>,
    );

    expect(screen.getByRole("link", { name: "Se connecter" }).className).toBe(
      buttonClasses({ variant: "secondary" }),
    );
  });
});
