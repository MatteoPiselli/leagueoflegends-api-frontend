"use server";

import { redirect } from "next/navigation";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/lib/session";
import { rememberSearch } from "./recent";
import { isRiotId, MAX_TYPED, parseRiotId, profilePath } from "@/lib/riot-id";
import type { SearchState } from "./types";

/** Opens the profile of the Riot ID typed in the search field, or says what is wrong with it. */
export async function search(_previous: SearchState, form: FormData): Promise<SearchState> {
  await requireUser();
  const typed = form.get("riotId");
  const value = typeof typed === "string" ? typed.slice(0, MAX_TYPED) : "";

  const riotId = parseRiotId(value);
  if (!isRiotId(riotId)) return { error: fr.search.problems[riotId], value };

  await rememberSearch(riotId);
  redirect(profilePath(riotId));
}
