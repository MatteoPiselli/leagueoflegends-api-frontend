"use client";

import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The words of a pill: they pulse while the page that was asked for loads. */
function PillLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "animate-pulse motion-reduce:animate-none motion-reduce:opacity-60" : undefined}>{children}</span>;
}

type PillLinkProps = {
  href: string;
  /** The choice the page currently shows. */
  active: boolean;
  /** Decorative, before the words. */
  icon?: ReactNode;
  children: ReactNode;
};

/**
 * One choice of a filter kept in the address (a league, a queue), so it survives a reload and
 * can be shared. The page stays where it is, and nothing is asked of the backend before a click.
 */
export function PillLink({ href, active, icon, children }: PillLinkProps) {
  return (
    <Link
      href={href}
      scroll={false}
      prefetch={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "flex h-11 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
        active ? "border-brand bg-brand-soft text-brand-on-soft" : "border-line-strong bg-surface text-ink-secondary hover:bg-raised hover:text-ink",
      )}
    >
      {icon}
      <PillLabel>{children}</PillLabel>
    </Link>
  );
}
