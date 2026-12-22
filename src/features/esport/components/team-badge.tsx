import { cn } from "@/lib/cn";
import type { Team } from "../types";

const SIZES = {
  sm: "size-6.5 rounded-md text-[9px]",
  md: "size-7.5 rounded-lg text-[10px]",
  lg: "size-9 rounded-[9px] text-[10px]",
};

/** "Karmine Corp" → "KC", "Fnatic" → "FNA". */
function initials(name: string): string {
  const words = name.split(/[\s.-]+/).filter(Boolean);
  const letters = words.length > 1 ? words.map((word) => word.charAt(0)).join("") : name;
  return letters.slice(0, 3).toUpperCase();
}

/** The short name of a team in a square. Decorative: the full name is always next to it. */
export function TeamBadge({ team, size = "md" }: { team: Pick<Team, "name" | "code">; size?: keyof typeof SIZES }) {
  return (
    <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center bg-line-strong font-bold", SIZES[size])}>
      {(team.code ?? initials(team.name)).slice(0, 4)}
    </span>
  );
}
