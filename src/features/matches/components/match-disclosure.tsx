"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { MatchDetail } from "../detail";
import { MatchDetailView } from "./match-detail";

type MatchDisclosureProps = {
  /** The row of the match, drawn by the server. */
  children: ReactNode;
  /** Name of the button: which match it unfolds. */
  label: string;
  detail: MatchDetail;
  version: string;
  /** The link to the match, without the site. */
  href: string;
  /** The match a link asked for: unfolded from the start, and the page stops on it. */
  linked?: boolean;
};

/**
 * A row of the list with the button that unfolds its detail. The detail is only drawn once
 * asked for; its data came with the list, so unfolding asks nothing of the server.
 */
export function MatchDisclosure({ children, label, detail, version, href, linked = false }: MatchDisclosureProps) {
  const [open, setOpen] = useState(linked);
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (linked) row.current?.scrollIntoView({ block: "start" });
  }, [linked]);
  return (
    // The scroll margin leaves room above for the title of the day, or « Match du lien ».
    <div ref={row} className="scroll-mt-16">
      <div className="flex items-center gap-x-4 px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-3">{children}</div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-label={label}
          onClick={() => setOpen(!open)}
          className="flex size-11 shrink-0 items-center justify-center rounded-[10px] border border-line-strong text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={cn(open && "rotate-180")}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      {open ? (
        <div id={id} className="border-t border-inset bg-bar p-4">
          <MatchDetailView detail={detail} version={version} href={href} />
        </div>
      ) : null}
    </div>
  );
}
