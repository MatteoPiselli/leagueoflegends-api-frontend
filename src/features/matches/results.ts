import { fr } from "@/lib/i18n/fr";

const text = fr.profile.matches.results;

/** How a result is drawn. The word is always written: the color only helps the eye. */
export const RESULTS = {
  win: { label: text.win, row: "bg-win-surface", ink: "text-win" },
  loss: { label: text.loss, row: "bg-loss-surface", ink: "text-loss" },
  remake: { label: text.remake, row: "bg-surface", ink: "text-ink-secondary" },
} as const;

/** A remake counts for nobody, whoever "won" it. */
export const resultOf = ({ remake, win }: { remake: boolean; win: boolean }) => RESULTS[remake ? "remake" : win ? "win" : "loss"];
