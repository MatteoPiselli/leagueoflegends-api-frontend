import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { formatRiotId, parseRiotIdSlug } from "@/features/search/riot-id";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

type ProfilePageProps = {
  params: Promise<{ riotId: string }>;
};

// Stand-in until the profile is built: the search needs somewhere to land.
export default async function ProfilePage({ params }: ProfilePageProps) {
  await requireUser();
  const riotId = parseRiotIdSlug((await params).riotId);
  if (!riotId) notFound();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <Link href="/" aria-label={fr.profile.backHome} className="self-start">
        <Logo height={40} />
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[22px] font-medium text-ink">{formatRiotId(riotId)}</h1>
        <p className="text-ink-muted">{fr.profile.comingSoon}</p>
      </div>
    </main>
  );
}
