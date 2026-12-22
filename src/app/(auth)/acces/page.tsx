import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { SIGN_IN_PATH, readAccessState } from "@/features/auth/routes";
import { fr } from "@/lib/i18n/fr";
import { getSessionAccount } from "@/lib/session";

type AccessPageProps = {
  searchParams: Promise<{ etat?: string | string[] }>;
};

/**
 * Shown instead of the app to someone who may not use it: right after a sign-in that was
 * not allowed (`?etat=`, no session), or when a session's access has ended (no `?etat=`).
 */
export default async function AccessPage({ searchParams }: AccessPageProps) {
  const state = readAccessState((await searchParams).etat);

  if (state) {
    const text = fr.auth.access[state];
    return (
      <AuthCard title={text.title}>
        <p className="text-ink-secondary">{text.message}</p>
        <Link href={SIGN_IN_PATH} className={buttonClasses({ variant: "secondary", className: "w-full" })}>
          {fr.auth.backToSignIn}
        </Link>
      </AuthCard>
    );
  }

  if (!(await getSessionAccount())) redirect(SIGN_IN_PATH);

  return (
    <AuthCard title={fr.auth.access.ended.title}>
      <p className="text-ink-secondary">{fr.auth.access.ended.message}</p>
      <div className="flex w-full flex-col gap-3">
        <SignOutButton className="w-full" />
        {/* The access may be back: the home page checks again. */}
        <Link href="/" className={buttonClasses({ variant: "ghost", className: "w-full" })}>
          {fr.auth.access.ended.retry}
        </Link>
      </div>
    </AuthCard>
  );
}
