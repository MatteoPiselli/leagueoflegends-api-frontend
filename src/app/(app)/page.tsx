import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { ADMIN_PATH } from "@/features/admin/types";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <Logo height={112} />
      <h1 className="font-display text-[22px] font-medium text-ink">{fr.home.title}</h1>
      <p className="text-ink-muted">{fr.home.underConstruction}</p>
      {user.owner ? (
        <Link href={ADMIN_PATH} className={buttonClasses({ variant: "secondary" })}>
          {fr.admin.link}
        </Link>
      ) : null}
      <SignOutButton variant="ghost" />
    </main>
  );
}
