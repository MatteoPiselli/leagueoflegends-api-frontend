"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";
import { formatDay } from "@/lib/dates";
import { answerRequest } from "../actions";
import { DEFAULT_DURATION, DURATIONS, type ActionState, type PendingRequest } from "../types";
import { Avatar } from "./avatar";

const initial: ActionState = { error: null };

export function AccessRequestItem({ request }: { request: PendingRequest }) {
  const [state, action, pending] = useActionState(answerRequest, initial);
  const durationId = useId();
  const text = fr.admin.requests;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <Avatar name={request.username} url={request.avatarUrl} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{request.username}</p>
          <p className="text-sm text-ink-muted">{text.askedOn(formatDay(request.requestedAt))}</p>
        </div>
      </div>
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={request.id} />
        <label htmlFor={durationId} className="sr-only">
          {text.duration(request.username)}
        </label>
        <select
          id={durationId}
          name="duration"
          // React resets the form after every action: remounting puts a failed choice back.
          key={state.duration}
          defaultValue={state.duration ?? DEFAULT_DURATION}
          className="h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-inset px-3 text-base text-ink sm:flex-none sm:text-sm"
        >
          {DURATIONS.map((duration) => (
            <option key={duration} value={duration}>
              {fr.admin.durations[duration]}
            </option>
          ))}
        </select>
        <Button type="submit" name="intent" value="accept" disabled={pending} aria-label={text.acceptName(request.username)}>
          {text.accept}
        </Button>
        <Button type="submit" name="intent" value="refuse" variant="ghost" disabled={pending} aria-label={text.refuseName(request.username)}>
          {text.refuse}
        </Button>
      </form>
      {state.error ? (
        <p role="alert" className="text-sm text-loss">
          {state.error}
        </p>
      ) : null}
    </li>
  );
}
