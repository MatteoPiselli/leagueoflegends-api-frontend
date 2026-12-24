import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ErrorStateProps = {
  title: string;
  /** `h1` when the error stands for a whole page, which has no other heading then. */
  titleAs?: "p" | "h1";
  message?: string;
  /** Usually a retry button. */
  action?: ReactNode;
  /**
   * Announces the error to screen readers. Only for an error that follows a user action:
   * sections that fail while the page loads would otherwise interrupt one another.
   */
  announce?: boolean;
  className?: string;
};

/** Error shown in place of a section's content. It has no frame: put it inside a Card. */
export function ErrorState({ title, titleAs: Title = "p", message, action, announce = false, className }: ErrorStateProps) {
  return (
    <div role={announce ? "alert" : undefined} className={cn("flex flex-col items-start gap-3", className)}>
      <div className="flex flex-col gap-1">
        <Title className="font-semibold text-ink">{title}</Title>
        {message ? <p className="text-ink-secondary">{message}</p> : null}
      </div>
      {action}
    </div>
  );
}
