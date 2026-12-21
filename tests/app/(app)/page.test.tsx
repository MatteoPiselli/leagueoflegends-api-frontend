import { render, screen } from "@testing-library/react";
import HomePage from "@/app/(app)/page";
import { fr } from "@/lib/i18n/fr";

describe("HomePage", () => {
  it("shows the app name as the main heading", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: fr.app.name })).toBeInTheDocument();
  });
});
