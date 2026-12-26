import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { fr } from "@/lib/i18n/fr";

type TopBarProps = {
  /** The search, between the logo and the actions. On a phone it takes the row below, and the logo is its emblem alone. */
  children: ReactNode;
  /** Buttons on the right. */
  actions?: ReactNode;
};

/** Bar at the top of the pages reached from the home page. The logo leads back to it. */
export function TopBar({ children, actions }: TopBarProps) {
  return (
    <header className="border-b border-line bg-bar">
      <div className="mx-auto flex max-w-310 flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 sm:gap-x-6 sm:px-6">
        <Link href="/" aria-label={fr.app.home} className="flex h-11 items-center">
          <Logo height={36} wordmark="sm" />
        </Link>
        <div className="order-last w-full md:order-none md:w-auto md:min-w-0 md:flex-[1_1_320px]">{children}</div>
        {actions ? <div className="ml-auto flex gap-1">{actions}</div> : null}
      </div>
    </header>
  );
}
