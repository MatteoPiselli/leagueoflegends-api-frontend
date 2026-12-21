import { fr } from "@/lib/i18n/fr";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-semibold">{fr.app.name}</h1>
      <p>{fr.home.underConstruction}</p>
    </main>
  );
}
