"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

/** The name of a league inside its link: it pulses while the league that was clicked loads. */
export function LeagueLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "animate-pulse motion-reduce:animate-none motion-reduce:opacity-60" : undefined}>{children}</span>;
}
