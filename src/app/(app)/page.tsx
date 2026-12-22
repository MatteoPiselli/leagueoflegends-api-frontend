import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { ADMIN_PATH } from "@/features/admin/types";
import { EsportBlock, EsportSkeleton } from "@/features/esport/components/esport-block";
import { LEAGUE_PARAM, leagueFromParam } from "@/features/esport/leagues";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { HeroDecor } from "@/features/search/components/hero-decor";
import { RecentSearches } from "@/features/search/components/recent-searches";
import { SearchForm } from "@/features/search/components/search-form";
import { getRecentSearches } from "@/features/search/recent";
import { getGameVersion, patchLabel } from "@/lib/ddragon";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";

const PATCH_NOTES_URL = "https://www.leagueoflegends.com/fr-fr/news/tags/patch-notes/";

type HomePageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function HomePage({ searchParams }: HomePageProps) {
  const user = await requireUser();
  const [recent, version, query] = await Promise.all([getRecentSearches(), getGameVersion(), searchParams]);
  const league = leagueFromParam(query[LEAGUE_PARAM]);

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-hero-line bg-hero">
          <HeroDecor />
          <div className="relative flex justify-end gap-1 px-2 pt-2 sm:px-4 sm:pt-4">
            {user.owner ? (
              <Link href={ADMIN_PATH} className={buttonClasses({ variant: "ghost" })}>
                {fr.admin.link}
              </Link>
            ) : null}
            <SignOutButton variant="ghost" />
          </div>
          <div className="relative mx-auto flex max-w-190 flex-col items-center gap-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-5 sm:pb-14">
            {/* One logo is displayed at a time: the large one does not fit a phone. */}
            <div className="sm:hidden">
              <Logo height={72} />
            </div>
            <div className="hidden sm:block">
              <Logo height={112} />
            </div>
            <h1 className="text-center font-display text-[22px] font-medium text-ink">{fr.home.title}</h1>
            <SearchForm />
            <RecentSearches recent={recent} />
            <a href={PATCH_NOTES_URL} target="_blank" rel="noopener noreferrer" className="text-center text-[13px] font-semibold text-brand-text hover:underline">
              {fr.home.patchNotes(patchLabel(version))}
            </a>
          </div>
        </section>
        {/* The search never waits for the esport block. On a change of league the block stays, picker
            and keyboard focus included, until the new one is ready. */}
        <Suspense fallback={<EsportSkeleton league={league} />}>
          <EsportBlock league={league} userId={user.userId} />
        </Suspense>
      </main>
      <footer className="mx-auto w-full max-w-310 px-4 pb-8 text-xs text-ink-muted sm:px-6">{fr.app.disclaimer}</footer>
    </div>
  );
}
