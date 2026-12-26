import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { AccessEntryItem } from "@/features/admin/components/access-entry-item";
import { AccessRequestItem } from "@/features/admin/components/access-request-item";
import { getAccessEntries, getPendingRequests } from "@/features/admin/queries";
import { fr } from "@/lib/i18n/fr";
import { requireOwner } from "@/lib/session";

export const metadata: Metadata = { title: `${fr.admin.title} · ${fr.app.name}` };

export default async function AdminPage() {
  const owner = await requireOwner();
  const [{ requests, full }, entries] = await Promise.all([getPendingRequests(owner.userId), getAccessEntries(owner.userId)]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-6">
        <Link href="/" aria-label={fr.admin.backHome} className="flex h-11 items-center self-start">
          <Logo height={40} />
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[22px] font-medium text-ink">{fr.admin.title}</h1>
          <p className="text-ink-muted">{fr.admin.intro}</p>
        </div>
      </header>

      <Card title={fr.admin.requests.title(requests.length)}>
        {full ? <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-on-soft">{fr.admin.requests.full}</p> : null}
        {requests.length === 0 ? (
          <p className="text-ink-muted">{fr.admin.requests.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {requests.map((request) => (
              <AccessRequestItem key={request.id} request={request} />
            ))}
          </ul>
        )}
      </Card>

      <Card title={fr.admin.entries.title(entries.length)}>
        {entries.length === 0 ? (
          <p className="text-ink-muted">{fr.admin.entries.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {entries.map((entry) => (
              <AccessEntryItem key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </Card>
    </main>
  );
}
