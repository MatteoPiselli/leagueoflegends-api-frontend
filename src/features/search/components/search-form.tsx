"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fr } from "@/lib/i18n/fr";
import { search } from "../actions";
import { MAX_TYPED } from "@/lib/riot-id";
import type { SearchState } from "../types";

const initial: SearchState = { error: null, value: "" };

type SearchFormProps = {
  /** `bar`: one 44 px line for the top bar, sent with Enter. */
  variant?: "hero" | "bar";
};

export function SearchForm({ variant = "hero" }: SearchFormProps) {
  const bar = variant === "bar";
  const [state, action, pending] = useActionState(search, initial);
  const errorId = useId();
  // The same between the field and its button as between the form and its error.
  const gap = bar ? "gap-2" : "gap-3";

  return (
    <div className={cn("flex w-full flex-col", gap)}>
      <form role="search" action={action} className={cn("flex w-full flex-wrap", gap)}>
        <label
          className={cn(
            // The field is the label: the ring of the focus goes around all of it, not the bare input.
            "flex min-w-0 items-center rounded-xl border border-field-line bg-raised focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink",
            bar ? "h-11 flex-1 gap-2 px-3" : "h-15 flex-[1_1_360px] gap-3 px-4",
          )}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5 shrink-0 stroke-ink-muted" strokeWidth="2" strokeLinecap="round">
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
            // 16 px on a phone: below that, iOS zooms into the field.
            className={cn("h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-muted", bar ? "text-base" : "text-lg")}
          />
          <span aria-hidden="true" className={cn("rounded-md bg-inset px-2 py-1 font-semibold text-ink-muted", bar ? "text-xs" : "text-[13px]")}>
            {fr.search.region}
          </span>
        </label>
        {/* In the bar the field is sent with Enter; the button stays for screen readers and for a tap. */}
        <Button type="submit" size={bar ? "md" : "xl"} variant={bar ? "secondary" : "primary"} disabled={pending} className={bar ? undefined : "w-full sm:w-auto"}>
          {pending ? fr.search.pending : fr.search.submit}
        </Button>
      </form>
      {state.error ? (
        <p id={errorId} role="alert" className={cn("w-full rounded-xl bg-loss-surface text-loss", bar ? "px-3 py-2 text-[13px]" : "px-4 py-3 text-center")}>
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
