import Link from "next/link";
import { PendingLabel } from "@/components/ui/pill-link";
import { cn } from "@/lib/cn";
import { fr } from "@/lib/i18n/fr";
import { profileHref, TABS, type ProfileTab, type Queue } from "@/lib/queues";

type ProfileTabsProps = {
  /** Address of the profile, without a query. */
  path: string;
  current: ProfileTab;
  /** Kept by every tab, like the length of the list of matches. */
  queue: Queue;
  matches: number;
};

/**
 * The panels of a profile as links, on a phone only: a wide screen shows them all. The open one
 * lives in the address, like the queue, so the page that comes back from the server is already right.
 */
export function ProfileTabs({ path, current, queue, matches }: ProfileTabsProps) {
  return (
    <nav aria-label={fr.profile.tabs.label} className="lg:hidden">
      <ul className="grid grid-cols-3 border-b border-line">
        {TABS.map((tab) => (
          <li key={tab}>
            <Link
              href={profileHref(path, { queue, tab, matches })}
              scroll={false}
              prefetch={false}
              aria-current={tab === current ? "page" : undefined}
              className={cn(
                // Its own line sits on the one of the row.
                "-mb-px flex h-11 items-center justify-center border-b-2 text-[13px] font-semibold transition-colors",
                tab === current ? "border-ink text-ink" : "border-transparent text-ink-muted hover:text-ink",
              )}
            >
              <PendingLabel>{fr.profile.tabs.names[tab]}</PendingLabel>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
