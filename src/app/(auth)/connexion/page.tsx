import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/auth-card";
import { DiscordSignInButton } from "@/features/auth/components/discord-sign-in-button";
import { UNAVAILABLE_ERROR } from "@/features/auth/routes";
import { fr } from "@/lib/i18n/fr";
import { getSessionAccount } from "@/lib/session";

type SignInPageProps = {
  searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[] }>;
};

/** Error codes Auth.js puts in `?error=`. Shown as is: they tell which step failed. */
const AUTH_ERROR_CODE = /^[A-Za-z]{1,40}$/;

/**
 * Only a path of this site: `/x`, never `//host`. Browsers read `\` as `/` and drop tabs and
 * line breaks, so `/\host` and `/<tab>/host` would leave the site too: both are refused.
 */
const SITE_PATH = /^\/(?!\/)[^\\\p{Cc}]*$/u;

function safeCallbackUrl(value: unknown): string {
  return typeof value === "string" && SITE_PATH.test(value) ? value : "/";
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
          {typeof error === "string" && error !== UNAVAILABLE_ERROR && AUTH_ERROR_CODE.test(error) ? (
            <span className="mt-1 block text-xs text-ink-muted">{fr.auth.errors.code(error)}</span>
          ) : null}
        </p>
      ) : null}
      <DiscordSignInButton callbackUrl={destination} />
    </AuthCard>
  );
}
