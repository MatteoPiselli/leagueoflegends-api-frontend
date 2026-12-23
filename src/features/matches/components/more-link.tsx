"use client";

import Link, { useLinkStatus } from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";

const text = fr.profile.matches;

/** The words of the link: they say so while the longer list loads. */
function Label() {
  const { pending } = useLinkStatus();
  return <span>{pending ? text.moreLoading : text.more}</span>;
}

/**
 * Asks for a longer list of matches. The length lives in the address, like the queue: the page
 * stays where it is, and the list already on screen is kept until the longer one arrives.
 */
export function MoreLink({ href }: { href: string }) {
  return (
    <Link href={href} scroll={false} prefetch={false} className={buttonClasses({ variant: "secondary", className: "w-full" })}>
      <Label />
    </Link>
  );
}
