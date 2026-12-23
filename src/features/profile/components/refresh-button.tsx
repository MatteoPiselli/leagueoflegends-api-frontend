"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fr } from "@/lib/i18n/fr";
import { refreshProfile } from "../actions";
import type { RefreshState, Summoner } from "../types";

const initial: RefreshState = { message: null, failed: false };

/** Asks the backend to read the player from Riot again. The page is redrawn by the action. */
export function RefreshButton({ summoner }: { summoner: Pick<Summoner, "puuid" | "gameName" | "tagLine" | "updatedAt"> }) {
  const [state, action, pending] = useActionState(refreshProfile, initial);
  const text = fr.profile.refresh;
  const shown = pending ? null : state.message;

  return (
    <form action={action} className="flex w-full flex-col gap-2 sm:w-auto sm:max-w-70 sm:items-end">
      <input type="hidden" name="puuid" value={summoner.puuid} />
      <input type="hidden" name="gameName" value={summoner.gameName} />
      <input type="hidden" name="tagLine" value={summoner.tagLine} />
      <input type="hidden" name="updatedAt" value={summoner.updatedAt} />
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("size-4 stroke-current", pending && "animate-spin motion-reduce:animate-none")} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
        {pending ? text.pending : text.submit}
      </Button>
      {/* Always there: screen readers only announce a status whose text changes. */}
      <p role="status" className="text-[13px] text-ink-muted empty:hidden sm:text-right">
        {shown && !state.failed ? shown : null}
      </p>
      {shown && state.failed ? (
        <p role="alert" className="text-[13px] text-loss sm:text-right">
          {shown}
        </p>
      ) : null}
    </form>
  );
}
