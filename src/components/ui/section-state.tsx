import type { ReactNode } from "react";
import type { BackendProblem } from "@/lib/backend";
import { fr } from "@/lib/i18n/fr";
import { Card } from "./card";
import { ErrorState } from "./error-state";
import { Skeleton } from "./skeleton";

/** The card of a section whose read failed: the cards around it are not affected. */
export function ProblemCard({ title, problem }: { title: string; problem: BackendProblem }) {
  const { title: what, message } = fr.profile.sectionProblems[problem];
  return (
    <Card title={title}>
      <ErrorState title={what} message={message} />
    </Card>
  );
}

/** The card of a section with nothing to list. `aside` still says what was looked at. */
export function EmptyCard({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <Card title={title} aside={aside}>
      <p className="text-[13px] text-ink-muted">{children}</p>
    </Card>
  );
}

/**
 * The card of a section that is loading. `row` sizes one of its rows, e.g. `h-11`; `loading` names what is awaited when it is
 * not the title. The rows are spaced like those of the lists they stand for: the card keeps its height when the list arrives.
 */
export function SkeletonCard({ title, rows, row, loading = title }: { title: string; rows: number; row: string; loading?: string }) {
  return (
    <Card title={title}>
      <div role="status" className="flex flex-col gap-1">
        <span className="sr-only">{fr.profile.stats.loading(loading)}</span>
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className={row} />
        ))}
      </div>
    </Card>
  );
}
