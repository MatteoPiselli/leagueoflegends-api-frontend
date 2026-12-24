import { render, screen } from "@testing-library/react";
import { ErrorState } from "@/components/ui/error-state";

describe("ErrorState", () => {
  it("shows the title, the message and the action", () => {
    render(
      <ErrorState
        title="Impossible de charger les matchs"
        message="Le serveur n'a pas répondu."
        action={<button type="button">Réessayer</button>}
      />,
    );

    expect(screen.getByText("Impossible de charger les matchs")).toBeInTheDocument();
    expect(screen.getByText("Le serveur n'a pas répondu.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
  });

  it("writes its title as plain text inside a card, which has its own heading", () => {
    render(<ErrorState title="Joueur introuvable" />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("Joueur introuvable").tagName).toBe("P");
  });

  it("writes its title as the heading of a page it stands for", () => {
    render(<ErrorState title="Cette page n'a pas pu s'afficher" titleAs="h1" message="Le service ne répond pas." />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Cette page n'a pas pu s'afficher$/);
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("stays silent by default, so sections failing together do not interrupt one another", () => {
    render(<ErrorState title="Joueur introuvable" />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("announces an error that follows a user action", () => {
    render(<ErrorState title="La mise à jour a échoué" announce />);

    expect(screen.getByRole("alert")).toHaveTextContent("La mise à jour a échoué");
  });
});
