import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Match, Team } from "../types";
import { TeamBadge } from "./team-badge";

function TeamSide({ team, side, dim }: { team: Team; side: "left" | "right"; dim: boolean }) {
  return (
    <span
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2.5",
        side === "left" && "flex-row-reverse",
        !team.code && "max-sm:flex-col max-sm:gap-1",
        dim && "text-ink-muted",
      )}
    >
      <TeamBadge team={team} />
      {/* A phone has no room for two full names side by side: the short one, in the square, is
          enough there. Without one, the name goes under the square, on two lines at most. */}
      <strong
        className={cn(
          "truncate text-sm font-semibold",
          team.code ? "max-sm:sr-only" : "max-sm:line-clamp-2 max-sm:max-w-full max-sm:text-center max-sm:text-xs max-sm:whitespace-normal",
        )}
      >
        {team.name}
      </strong>
    </span>
  );
}

type MatchRowProps = {
  match: Match;
  /** Hour or date, at the start of the row. */
  when: ReactNode;
  /** Format or score, between the two teams. */
  middle: ReactNode;
};

/** One match: when, first team, format or score, second team. The loser of a finished match is dimmed. */
export function MatchRow({ match, when, middle }: MatchRowProps) {
  const [first, second] = match.teams;
  return (
    <li className="flex min-h-13 items-center gap-3 rounded-xl bg-raised px-3.5 py-2">
      <span className="w-12 shrink-0 text-xs text-ink-muted">{when}</span>
      <TeamSide team={first} side="left" dim={first.outcome === "loss"} />
      <span className="w-14 shrink-0 text-center">{middle}</span>
      <TeamSide team={second} side="right" dim={second.outcome === "loss"} />
    </li>
  );
}
