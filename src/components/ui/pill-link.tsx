"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The words of a link that keeps the page in place: they pulse while the page that was asked for
 * loads, and the link says it is busy to a screen reader.
 */
export function PendingLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  const label = useRef<HTMLSpanElement>(null);
  // The status of a link is only known inside it: it is written on the link from here.
  useEffect(() => {
    const link = label.current?.closest("a");
    if (!pending || !link) return;
    link.setAttribute("aria-busy", "true");
    return () => link.removeAttribute("aria-busy");
  }, [pending]);
  return (
    <span ref={label} className={pending ? "animate-pulse motion-reduce:animate-none motion-reduce:opacity-60" : undefined}>
      {children}
    </span>
  );
}

/** Brings the chosen pill into its scrolling line, without moving the page. */
function reveal(pill: HTMLElement | null) {
  const line = pill?.closest("ul");
  if (!pill || !line) return;
  const past = pill.getBoundingClientRect().right - line.getBoundingClientRect().right;
  if (past > 0) line.scrollLeft += past + 16;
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
      ref={active ? reveal : undefined}
      className={cn(
        "flex h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors",
        active ? "border-brand bg-brand-soft text-brand-on-soft" : "border-line-strong bg-surface text-ink-secondary hover:bg-raised hover:text-ink",
      )}
    >
      {icon}
      <PendingLabel>{children}</PendingLabel>
    </Link>
  );
}

/**
 * The pills of one filter, each in its `li`. They wrap on a wide screen. On a phone they stay on
 * one line that scrolls sideways, out to the edges of the screen: the pages keep 16 px of margin there.
 */
export function PillNav({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label} className="min-w-0 max-sm:w-full">
      {/* A scrolling box clips what leaves it: the padding above and below keeps the focus ring whole. */}
      <ul className="scrollbar-none flex gap-2 *:shrink-0 max-sm:-mx-4 max-sm:-my-2 max-sm:overflow-x-auto max-sm:px-4 max-sm:py-2 sm:flex-wrap">{children}</ul>
    </nav>
  );
}
