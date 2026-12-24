import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TopBar } from "@/components/ui/top-bar";
import { AccountActions } from "@/app/(app)/_components/account-actions";
import { ProfileSections } from "@/app/(app)/_components/profile-sections";
import { ProfileHeader, ProfileHeaderSkeleton } from "@/features/profile/components/profile-header";
import { SearchForm } from "@/features/search/components/search-form";
import { fr } from "@/lib/i18n/fr";
import { MATCHES_PARAM, matchesFromParam, QUEUE_PARAM, queueFromParam, TAB_PARAM, tabFromParam } from "@/lib/queues";
import { formatRiotId, parseRiotIdSlug } from "@/lib/riot-id";
import { requireUser } from "@/lib/session";

type ProfilePageProps = {
  params: Promise<{ riotId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// "Mettre à jour" has Riot read the player again, which can take tens of seconds the first
// time. A page's limit is also the limit of the Server Actions sent from it, redraw included.
export const maxDuration = 60;

export async function generateMetadata({ params }: Pick<ProfilePageProps, "params">): Promise<Metadata> {
  await requireUser();
  const riotId = parseRiotIdSlug((await params).riotId);
  return riotId ? { title: fr.profile.title(formatRiotId(riotId)) } : {};
}

export default async function ProfilePage({ params, searchParams }: ProfilePageProps) {
  const user = await requireUser();
  const [{ riotId: slug }, query] = await Promise.all([params, searchParams]);
  const riotId = parseRiotIdSlug(slug);
  if (!riotId) notFound();
  const player = formatRiotId(riotId).toLowerCase();

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar actions={<AccountActions owner={user.owner} />}>
        <SearchForm variant="bar" />
      </TopBar>
      <main className="mx-auto flex w-full max-w-310 flex-1 flex-col gap-6 px-4 pt-5 pb-16 sm:px-6 sm:pt-7">
        {/* The bar and the name never wait for Riot. Keyed by player: a search from here shows
            the skeleton of the new player instead of the previous one's header. */}
        <Suspense key={player} fallback={<ProfileHeaderSkeleton riotId={riotId} />}>
          <ProfileHeader riotId={riotId} userId={user.userId} />
        </Suspense>
        {/* Nothing in its place while the player is read: the header's skeleton already says so. */}
        <Suspense key={`${player}-sections`} fallback={null}>
          <ProfileSections
            riotId={riotId}
            userId={user.userId}
            queue={queueFromParam(query[QUEUE_PARAM])}
            tab={tabFromParam(query[TAB_PARAM])}
            matches={matchesFromParam(query[MATCHES_PARAM])}
          />
        </Suspense>
      </main>
      <footer className="mx-auto w-full max-w-310 px-4 pb-8 text-xs text-ink-muted sm:px-6">{fr.app.disclaimer}</footer>
    </div>
  );
}
