import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardProps = {
  /** Shown as the card heading, and used to name the section. */
  title?: string;
  /** Heading level of the title: 3 for a card inside a section that has its own heading. */
  level?: 2 | 3;
  /** Shown on the line of the title, at its right: what the card is computed from. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Card({ title, level = 2, aside, children, className }: CardProps) {
  const headingId = useId();
  const Heading = level === 3 ? "h3" : "h2";

  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn("flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5", className)}
    >
      {title ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Heading id={headingId} className="text-[15px] font-semibold text-ink">
            {title}
          </Heading>
          {aside ? <span className="text-xs text-ink-muted">{aside}</span> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
