import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardProps = {
  /** Shown as the card heading, and used to name the section. */
  title?: string;
  children: ReactNode;
  className?: string;
};

export function Card({ title, children, className }: CardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn("flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5", className)}
    >
      {title ? (
        <h2 id={headingId} className="text-[15px] font-semibold text-ink">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
