import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TopBar } from "@/components/ui/top-bar";
import { AccountActions } from "@/app/(app)/_components/account-actions";
import { ProfileHeader, ProfileHeaderSkeleton } from "@/features/profile/components/profile-header";
import { SearchForm } from "@/features/search/components/search-form";
import { fr } from "@/lib/i18n/fr";
import { formatRiotId, parseRiotIdSlug } from "@/lib/riot-id";
import { requireUser } from "@/lib/session";

type ProfilePageProps = {
  params: Promise<{ riotId: string }>;
};

// "Mettre à jour" has Riot read the player again, which can take tens of seconds the first
// time. A page's limit is also the limit of the Server Actions sent from it, redraw included.
export const maxDuration = 60;

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  await requireUser();
  const riotId = parseRiotIdSlug((await params).riotId);
  return riotId ? { title: fr.profile.title(formatRiotId(riotId)) } : {};
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const user = await requireUser();
  const riotId = parseRiotIdSlug((await params).riotId);
  if (!riotId) notFound();

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar actions={<AccountActions owner={user.owner} />}>
        <SearchForm variant="bar" />
      </TopBar>
      <main className="mx-auto flex w-full max-w-310 flex-1 flex-col gap-6 px-4 pt-5 pb-16 sm:px-6 sm:pt-7">
        {/* The bar and the name never wait for Riot. Keyed by player: a search from here shows
            the skeleton of the new player instead of the previous one's header. */}
        <Suspense key={formatRiotId(riotId).toLowerCase()} fallback={<ProfileHeaderSkeleton riotId={riotId} />}>
          <ProfileHeader riotId={riotId} userId={user.userId} />
        </Suspense>
      </main>
      <footer className="mx-auto w-full max-w-310 px-4 pb-8 text-xs text-ink-muted sm:px-6">{fr.app.disclaimer}</footer>
    </div>
  );
}
