import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

type AuthCardProps = {
  title: string;
  children: ReactNode;
};

/** Frame shared by the two pages shown without a session. */
export function AuthCard({ title, children }: AuthCardProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-hero p-6">
      <div className="flex w-full max-w-110 flex-col items-center gap-8 rounded-2xl border border-hero-line bg-surface p-6 text-center sm:p-8">
        <Logo height={56} />
        <h1 className="font-display text-[22px] font-medium text-ink">{title}</h1>
        {children}
      </div>
    </main>
  );
}
