"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { Team } from "../types";

const SIZES = {
  sm: { box: "size-6.5 rounded-md text-[9px]", pixels: 26 },
  md: { box: "size-7.5 rounded-lg text-[10px]", pixels: 30 },
  lg: { box: "size-9 rounded-[9px] text-[10px]", pixels: 36 },
};

/** "Karmine Corp" → "KC", "Fnatic" → "FNA". */
function initials(name: string): string {
  const words = name.split(/[\s.-]+/).filter(Boolean);
  const letters = words.length > 1 ? words.map((word) => word.charAt(0)).join("") : name;
  return letters.slice(0, 3).toUpperCase();
}

// The image host of Leaguepedia answers 403 to anything that is not a browser, the image
// optimizer of Next included: its thumbnails, already small, are asked by the browser itself.
const OPTIMIZED = "https://static.lolesports.com/";

type TeamBadgeProps = { team: Pick<Team, "name" | "code" | "image">; size?: keyof typeof SIZES };

/**
 * The logo of a team in a square, or its short name when there is no logo or it does not load.
 * Decorative: the name is always next to it, at least for screen readers.
 */
export function TeamBadge({ team, size = "md" }: TeamBadgeProps) {
  // Tied to the address: a row may show another team after a refresh.
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const { box, pixels } = SIZES[size];

  return (
    <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center overflow-hidden bg-line-strong font-bold", box)}>
      {team.image && team.image !== failedImage ? (
        <Image
          src={team.image}
          alt=""
          width={pixels}
          height={pixels}
          unoptimized={!team.image.startsWith(OPTIMIZED)}
          referrerPolicy="no-referrer"
          className="size-full object-contain p-0.5"
          onError={() => setFailedImage(team.image)}
        />
      ) : (
        (team.code ?? initials(team.name)).slice(0, 4)
      )}
    </span>
  );
}
