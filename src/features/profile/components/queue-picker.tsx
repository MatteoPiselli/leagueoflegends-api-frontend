import { PillLink } from "@/components/ui/pill-link";
import { fr } from "@/lib/i18n/fr";
import { QUEUES, queueHref, type Queue } from "@/lib/queues";

/** The queues as links: the choice lives in the address of the profile. */
export function QueuePicker({ path, current }: { path: string; current: Queue }) {
  return (
    <nav aria-label={fr.profile.queues.label}>
      <ul className="flex flex-wrap gap-1.5">
        {QUEUES.map((queue) => (
          <li key={queue}>
            <PillLink href={queueHref(path, queue)} active={queue === current}>
              {fr.profile.queues.names[queue]}
            </PillLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
