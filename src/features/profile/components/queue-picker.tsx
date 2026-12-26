import { PillLink, PillNav } from "@/components/ui/pill-link";
import { fr } from "@/lib/i18n/fr";
import { profileHref, QUEUES, type ProfileTab, type Queue } from "@/lib/queues";

/** The queues as links: the choice lives in the address of the profile. Another queue keeps the open tab. */
export function QueuePicker({ path, current, tab }: { path: string; current: Queue; tab: ProfileTab }) {
  return (
    <PillNav label={fr.profile.queues.label}>
      {QUEUES.map((queue) => (
        <li key={queue}>
          <PillLink href={profileHref(path, { queue, tab })} active={queue === current}>
            {fr.profile.queues.names[queue]}
          </PillLink>
        </li>
      ))}
    </PillNav>
  );
}
