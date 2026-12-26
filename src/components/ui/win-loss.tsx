import { fr } from "@/lib/i18n/fr";

/** "142 V · 121 D" for the eye, "142 victoires, 121 défaites" for a screen reader. */
export function WinLoss({ wins, losses }: { wins: number; losses: number }) {
  return (
    <>
      <span aria-hidden="true">{fr.profile.stats.record(wins, losses)}</span>
      <span className="sr-only">{fr.profile.stats.recordSpoken(wins, losses)}</span>
    </>
  );
}
