"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { fr } from "@/lib/i18n/fr";

type AppErrorProps = {
  reset: () => void;
};

/** Shown when a page of the app throws, for instance when the backend is down. */
export default function AppError({ reset }: AppErrorProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <ErrorState
        announce
        title={fr.errors.title}
        titleAs="h1"
        message={fr.errors.message}
        action={<Button onClick={reset}>{fr.errors.retry}</Button>}
      />
    </main>
  );
}
