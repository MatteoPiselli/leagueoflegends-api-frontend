"use server";

import { revalidatePath } from "next/cache";
import { BackendError, backendFetch, backendPath } from "@/lib/backend";
import { fr } from "@/lib/i18n/fr";
import { requireOwner } from "@/lib/session";
import { ADMIN_PATH, DURATIONS, type ActionState, type Duration } from "./types";

const ID = /^[a-f\d]{24}$/;
const DAYS: Record<Duration, 7 | 30 | 90 | null> = { "7": 7, "30": 30, "90": 90, never: null };

const readId = (form: FormData) => {
  const id = form.get("id");
  return typeof id === "string" && ID.test(id) ? id : null;
};
const isDuration = (value: unknown): value is Duration => DURATIONS.includes(value as Duration);
const invalid: ActionState = { error: fr.admin.errors.failed };

/**
 * Sends a change of the access list to the backend, then refreshes the page. A 404 means the
 * request or the entry is already gone (answered from another tab): the refresh shows it.
 */
async function change(call: () => Promise<unknown>): Promise<ActionState> {
  try {
    await call();
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    if (error.status !== 404) {
      console.error(`Access list change failed: ${error.status} ${error.code}`);
      return { error: error.status === 429 ? fr.admin.errors.tooMany : fr.admin.errors.failed };
    }
  }
  revalidatePath(ADMIN_PATH);
  return { error: null };
}

/** Accepts a request for the chosen duration, or refuses it, depending on the button pressed. */
export async function answerRequest(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { userId } = await requireOwner();
  const id = readId(form);
  const intent = form.get("intent");
  if (!id) return invalid;

  if (intent === "refuse") {
    return change(() => backendFetch(backendPath`/internal/access/requests/${id}`, { method: "DELETE", userId }));
  }
  const duration = form.get("duration");
  if (intent !== "accept" || !isDuration(duration)) return invalid;
  const result = await change(() =>
    backendFetch(backendPath`/internal/access/requests/${id}/accept`, { method: "POST", body: { expiresInDays: DAYS[duration] }, userId }),
  );
  return result.error ? { ...result, duration } : result;
}

/** Takes a person off the access list. Their session is cut at the next access check. */
export async function removeEntry(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { userId } = await requireOwner();
  const id = readId(form);
  if (!id) return invalid;
  return change(() => backendFetch(backendPath`/internal/access/entries/${id}`, { method: "DELETE", userId }));
}
