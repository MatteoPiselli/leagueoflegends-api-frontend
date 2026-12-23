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

  return (
    <div className={cn("flex w-full flex-col", bar ? "gap-2" : "gap-3")}>
      <form action={action} className="flex w-full flex-wrap gap-2.5">
        <label
          className={cn(
            "flex min-w-0 items-center border border-field-line bg-raised focus-within:border-ink",
            bar ? "h-11 flex-1 gap-2.5 rounded-[10px] px-3.5" : "h-15 flex-[1_1_360px] gap-3 rounded-xl px-4.5",
          )}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("shrink-0 stroke-ink-muted", bar ? "size-4.5" : "size-5.5")} strokeWidth="2" strokeLinecap="round">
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
            className={cn("h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-muted", bar ? "text-base md:text-[15px]" : "text-lg")}
          />
          <span aria-hidden="true" className={cn("rounded-md bg-inset font-semibold text-ink-muted", bar ? "px-2 py-1 text-xs" : "px-2.25 py-1.25 text-[13px]")}>
            {fr.search.region}
          </span>
        </label>
        {/* In the bar the field is sent with Enter; the button stays for screen readers and for a tap. */}
        <Button type="submit" size={bar ? "md" : "xl"} variant={bar ? "secondary" : "primary"} disabled={pending} className={bar ? undefined : "w-full sm:w-auto"}>
          {pending ? fr.search.pending : fr.search.submit}
        </Button>
      </form>
      {state.error ? (
        <p id={errorId} role="alert" className={cn("w-full rounded-xl bg-loss-surface text-loss", bar ? "px-3.5 py-2 text-[13px]" : "px-4 py-3 text-center")}>
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
