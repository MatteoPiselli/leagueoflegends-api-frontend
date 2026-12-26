import { render, screen } from "@testing-library/react";
import { Card } from "@/components/ui/card";

describe("Card", () => {
  it("names its section after the title", () => {
    render(<Card title="Prochains matchs">contenu</Card>);

    expect(screen.getByRole("region", { name: "Prochains matchs" })).toHaveTextContent("contenu");
    expect(screen.getByRole("heading", { level: 2, name: "Prochains matchs" })).toBeInTheDocument();
  });

  it("renders without a heading when there is no title", () => {
    render(<Card>contenu</Card>);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("contenu")).toBeInTheDocument();
  });
});
