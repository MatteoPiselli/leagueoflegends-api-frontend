import { render, screen, within } from "@testing-library/react";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { fr } from "@/lib/i18n/fr";

describe("SkeletonCard", () => {
  it("already shows the title of the section, and tells screen readers that it is loading", () => {
    render(<SkeletonCard title="Champions" rows={5} row="h-11" />);

    const card = screen.getByRole("region", { name: "Champions" });
    expect(within(card).getByRole("heading", { level: 2, name: "Champions" })).toBeInTheDocument();
    const status = within(card).getByRole("status");
    expect(status.textContent).toBe("Chargement\u00a0: Champions");
    expect(status.textContent).toBe(fr.profile.stats.loading("Champions"));
    // The words are for a screen reader: the grey rows say it to the eye.
    expect(status.firstElementChild).toHaveClass("sr-only");
  });

  it.each([1, 3, 5])("draws %d rows of the size asked for, hidden from screen readers", (rows) => {
    render(<SkeletonCard title="Champions" rows={rows} row="h-11" />);

    const blocks = [...screen.getByRole("status").querySelectorAll('[aria-hidden="true"]')];
    expect(blocks).toHaveLength(rows);
    for (const block of blocks) expect(block).toHaveClass("h-11", "animate-pulse");
    // The rows are spaced like those of the list they stand for.
    expect(screen.getByRole("status")).toHaveClass("flex", "flex-col", "gap-1");
  });

  it("names what is awaited when it is not the title of the card", () => {
    render(<SkeletonCard title="Classé Solo/Duo" rows={1} row="h-14" loading="Classement" />);

    expect(screen.getByRole("region", { name: "Classé Solo/Duo" })).toBeInTheDocument();
    expect(screen.getByRole("status").textContent).toBe("Chargement\u00a0: Classement");
  });
});

describe("EmptyCard", () => {
  it("says there is nothing to list, under the title and next to what was looked at", () => {
    render(
      <EmptyCard title="Champions" aside="Flex">
        Aucun match récent.
      </EmptyCard>,
    );

    const card = within(screen.getByRole("region", { name: "Champions" }));
    expect(card.getByText("Flex")).toBeInTheDocument();
    expect(card.getByText("Aucun match récent.").tagName).toBe("P");
  });
});

describe("ProblemCard", () => {
  it.each(["notFound", "busy", "unavailable"] as const)("says in French why the section could not be read (%s), without announcing it", (problem) => {
    render(<ProblemCard title="Champions" problem={problem} />);

    const card = within(screen.getByRole("region", { name: "Champions" }));
    expect(card.getByText(fr.profile.sectionProblems[problem].title)).toBeInTheDocument();
    expect(card.getByText(fr.profile.sectionProblems[problem].message)).toBeInTheDocument();
    // Several sections may fail together: none interrupts the others.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
