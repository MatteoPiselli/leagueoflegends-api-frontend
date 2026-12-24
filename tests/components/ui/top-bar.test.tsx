import { render, screen, within } from "@testing-library/react";
import { TopBar } from "@/components/ui/top-bar";
import { fr } from "@/lib/i18n/fr";

describe("TopBar", () => {
  it("leads back to the home page by its logo, and holds what it is given", () => {
    render(
      <TopBar>
        <input aria-label="Recherche" />
      </TopBar>,
    );

    const bar = within(screen.getByRole("banner"));
    expect(bar.getByRole("link", { name: fr.app.home })).toHaveAttribute("href", "/");
    // 44 px for a finger.
    expect(bar.getByRole("link", { name: fr.app.home })).toHaveClass("h-11");
    expect(bar.getByRole("textbox", { name: "Recherche" })).toBeInTheDocument();
  });

  it("puts the actions on the right, after the logo and the search", () => {
    render(
      <TopBar actions={<button type="button">Se déconnecter</button>}>
        <input aria-label="Recherche" />
      </TopBar>,
    );

    const actions = screen.getByRole("button", { name: "Se déconnecter" }).parentElement as HTMLElement;
    expect(actions).toHaveClass("ml-auto", "flex");
    expect(screen.getByRole("textbox").compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // On a phone the search takes the row below: the logo and the actions share the first.
    expect(screen.getByRole("textbox").parentElement).toHaveClass("order-last", "w-full", "md:order-none");
  });

  it("keeps no empty box for actions it was not given", () => {
    render(
      <TopBar>
        <input aria-label="Recherche" />
      </TopBar>,
    );

    const row = screen.getByRole("banner").firstElementChild as HTMLElement;
    // The logo and the search, nothing else.
    expect(row.children).toHaveLength(2);
    expect(row.querySelector(".ml-auto")).toBeNull();
  });
});
