import { render } from "@testing-library/react";
import { Skeleton } from "@/components/ui/skeleton";

describe("Skeleton", () => {
  it("is hidden from assistive tech and takes its size from the caller", () => {
    const { container } = render(<Skeleton className="h-6 w-40" />);
    const block = container.firstElementChild;

    expect(block).toHaveAttribute("aria-hidden", "true");
    expect(block).toHaveClass("h-6", "w-40");
  });
});
