"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { readMatchRanks } from "../actions";
import type { MatchDetail } from "../detail";
import { MatchDetailView } from "./match-detail";

type MatchDisclosureProps = {
  /** The row of the match, drawn by the server. */
  children: ReactNode;
  /** Name of the button: which match it unfolds. */
  label: string;
  detail: MatchDetail;
  version: string;
};

/**
 * A row of the list with the button that unfolds its detail. The detail is only drawn once
 * asked for; its data came with the list, so it shows at once. Only the ranks of the players
 * may be missing: they are asked for the first time a match is unfolded, and arrive after the rest.
 */
export function MatchDisclosure({ children, label, detail, version }: MatchDisclosureProps) {
  const [open, setOpen] = useState(false);
  const [ranks, setRanks] = useState(detail.ranks);
  const [loading, startLoading] = useTransition();
  const id = useId();
  const toggle = () => {
    setOpen(!open);
    // Ranks that could not be read are asked for again each time the match is unfolded.
    if (open || ranks || loading) return;
    const players = detail.teams.reduce((count, team) => count + team.players.length, 0);
    startLoading(async () => {
      // A call that fails outright (network, server) leaves the detail as it is, without ranks.
      const read = await readMatchRanks(detail.matchId, players).catch(() => null);
      if (read) setRanks(read);
    });
  };
  return (
    <div>
      {/* On a phone the row is three lines tall: the button stays level with the first. */}
      <div className="flex items-start gap-x-3 px-4 py-3 sm:items-center sm:gap-x-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-3">{children}</div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-label={label}
          onClick={toggle}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line-strong text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={cn(open && "rotate-180")}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      {open ? (
        <div id={id} className="border-t border-inset bg-bar p-4">
          <MatchDetailView detail={detail} version={version} ranks={ranks} loading={loading} />
        </div>
      ) : null}
    </div>
  );
}
