import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { ADMIN_PATH } from "@/features/admin/types";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { fr } from "@/lib/i18n/fr";

/** What the signed-in person can do from the top of any page: the access list for the owner, and signing out. */
export function AccountActions({ owner }: { owner: boolean }) {
  return (
    <>
      {owner ? (
        <Link href={ADMIN_PATH} className={buttonClasses({ variant: "ghost" })}>
          {fr.admin.link}
        </Link>
      ) : null}
      <SignOutButton variant="ghost" />
    </>
  );
}
