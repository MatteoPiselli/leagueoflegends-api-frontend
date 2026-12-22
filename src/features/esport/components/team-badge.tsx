"use client";

import Image from "next/image";
import { useState } from "react";
import type { Team } from "../types";

const PIXELS = 30;

/** "Karmine Corp" → "KC", "Fnatic" → "FNA". */
function initials(name: string): string {
  const words = name.split(/[\s.-]+/).filter(Boolean);
  const letters = words.length > 1 ? words.map((word) => word.charAt(0)).join("") : name;
  return letters.slice(0, 3).toUpperCase();
}

/**
 * The logo of a team in a square, or its short name when there is no logo or it does not load.
 * Decorative: the name is always next to it, at least for screen readers.
 */
export function TeamBadge({ team }: { team: Pick<Team, "name" | "code" | "image"> }) {
  // Tied to the address: a row may show another team after a refresh.
  const [failedImage, setFailedImage] = useState<string | null>(null);

  return (
    <span aria-hidden="true" className="flex size-7.5 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-line-strong text-[10px] font-bold">
      {team.image && team.image !== failedImage ? (
        <Image
          src={team.image}
          alt=""
          width={PIXELS}
          height={PIXELS}
          // The image host of Leaguepedia answers 403 to anything that is not a browser, the image
          // optimizer of Next included: its thumbnails, already small, are asked by the browser itself.
          unoptimized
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
