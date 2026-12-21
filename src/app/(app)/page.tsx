import { Logo } from "@/components/ui/logo";
import { fr } from "@/lib/i18n/fr";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <Logo height={112} />
      <h1 className="font-display text-[22px] font-medium text-ink">{fr.home.title}</h1>
      <p className="text-ink-muted">{fr.home.underConstruction}</p>
    </main>
  );
}
