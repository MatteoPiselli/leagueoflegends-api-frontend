"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";
import { search } from "../actions";
import { MAX_TYPED } from "../riot-id";
import type { SearchState } from "../types";

const initial: SearchState = { error: null, value: "" };

export function SearchForm() {
  const [state, action, pending] = useActionState(search, initial);
  const errorId = useId();

  return (
    <div className="flex w-full flex-col gap-3">
      <form action={action} className="flex w-full flex-wrap gap-2.5">
        <label className="flex h-15 min-w-0 flex-[1_1_360px] items-center gap-3 rounded-xl border border-field-line bg-raised px-4.5 focus-within:border-ink">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5.5 shrink-0 stroke-ink-muted" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className="sr-only">{fr.search.label}</span>
          <input
            name="riotId"
            defaultValue={state.value}
            placeholder={fr.search.placeholder}
            maxLength={MAX_TYPED}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? errorId : undefined}
            className="h-full min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-ink-muted"
          />
          <span aria-hidden="true" className="rounded-md bg-inset px-2.25 py-1.25 text-[13px] font-semibold text-ink-muted">{fr.search.region}</span>
        </label>
        <Button type="submit" size="xl" disabled={pending} className="w-full sm:w-auto">
          {pending ? fr.search.pending : fr.search.submit}
        </Button>
      </form>
      {state.error ? (
        <p id={errorId} role="alert" className="w-full rounded-xl bg-loss-surface px-4 py-3 text-center text-loss">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
