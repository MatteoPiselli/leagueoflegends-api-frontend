import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AppError from "@/app/(app)/error";
import { fr } from "@/lib/i18n/fr";

describe("AppError", () => {
  it("says what happened as the main heading of the page, and announces it", () => {
    render(<AppError reset={jest.fn()} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(fr.errors.title);
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByRole("main")).toContainElement(screen.getByRole("heading", { level: 1 }));
    expect(screen.getByRole("alert")).toHaveTextContent(fr.errors.message);
  });

  it("offers to try again", async () => {
    const reset = jest.fn();
    render(<AppError reset={reset} />);

    await userEvent.click(screen.getByRole("button", { name: fr.errors.retry }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
