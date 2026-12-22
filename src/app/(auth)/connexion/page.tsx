import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import { DiscordSignInButton } from "@/features/auth/components/discord-sign-in-button";
import { UNAVAILABLE_ERROR } from "@/features/auth/routes";
import { fr } from "@/lib/i18n/fr";
import { getSessionAccount } from "@/lib/session";

type SignInPageProps = {
  searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[] }>;
};

/** Only a path of this site: `/x`, never `//host` or `/\host`. */
function safeCallbackUrl(value: unknown): string {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : "/";
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { callbackUrl, error } = await searchParams;
  const destination = safeCallbackUrl(callbackUrl);
  if (await getSessionAccount()) redirect(destination);

  return (
    <AuthCard title={fr.auth.invitationOnly}>
      <p className="text-ink-secondary">{fr.auth.intro}</p>
      {error ? (
        <p role="alert" className="w-full rounded-xl bg-loss-surface px-4 py-3 text-loss">
          {error === UNAVAILABLE_ERROR ? fr.auth.errors.unavailable : fr.auth.errors.generic}
        </p>
      ) : null}
      <DiscordSignInButton callbackUrl={destination} />
    </AuthCard>
  );
}
