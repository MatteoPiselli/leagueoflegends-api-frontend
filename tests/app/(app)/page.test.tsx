import { render, screen } from "@testing-library/react";
import HomePage from "@/app/(app)/page";
import { fr } from "@/lib/i18n/fr";

describe("HomePage", () => {
  it("shows what the app does as the main heading", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: fr.home.title })).toBeInTheDocument();
  });
});
