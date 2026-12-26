"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";
import { formatDay } from "@/lib/dates";
import { removeEntry } from "../actions";
import type { AccessEntry, ActionState } from "../types";
import { Avatar } from "./avatar";

const initial: ActionState = { error: null };

function expiry(entry: AccessEntry): string {
  const text = fr.admin.entries;
  if (!entry.expiresAt) return text.noEnd;
  return entry.expired ? text.endedOn(formatDay(entry.expiresAt)) : text.until(formatDay(entry.expiresAt));
}

export function AccessEntryItem({ entry }: { entry: AccessEntry }) {
  const [state, action, pending] = useActionState(removeEntry, initial);
  // Removing cuts someone's access: it takes a second click.
  const [confirming, setConfirming] = useState(false);
  // An error given up on with "Annuler" does not come back with the next confirmation.
  const [dismissed, setDismissed] = useState<ActionState>(initial);
  const text = fr.admin.entries;

  // The focused button is replaced on each step: keep the keyboard where the action is.
  const removeButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);
  useEffect(() => {
    if (confirming) cancelButton.current?.focus();
    else if (wasConfirming.current) removeButton.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  const cancel = () => {
    setDismissed(state);
    setConfirming(false);
  };

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={entry.name} url={entry.avatarUrl} />
        {/* Wide enough for a name: the two buttons of the confirmation go to the next line on a phone. */}
        <div className="min-w-0 flex-[1_1_9rem]">
          <p className="truncate font-semibold text-ink">{entry.name}</p>
          <p className="text-sm text-ink-muted">{expiry(entry)}</p>
        </div>
        {confirming ? (
          <form action={action} className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <input type="hidden" name="id" value={entry.id} />
            <Button type="submit" disabled={pending} aria-label={text.confirmName(entry.name)}>
              {text.confirm}
            </Button>
            <Button ref={cancelButton} variant="ghost" disabled={pending} onClick={cancel}>
              {text.cancel}
            </Button>
          </form>
        ) : (
          <Button ref={removeButton} variant="secondary" aria-label={text.removeName(entry.name)} onClick={() => setConfirming(true)}>
            {text.remove}
          </Button>
        )}
      </div>
      {confirming && state !== dismissed && state.error ? (
        <p role="alert" className="text-sm text-loss">
          {state.error}
        </p>
      ) : null}
    </li>
  );
}
