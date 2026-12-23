import { fr } from "@/lib/i18n/fr";

const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/** "22 décembre 2026", in French time whatever the server's time zone. */
export function formatDay(iso: string): string {
  return format(DAY, iso);
}

const PARIS = { timeZone: "Europe/Paris" } as const;
const WEEK_DAY = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", ...PARIS });
const DAY_MONTH = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", ...PARIS });
const SHORT_DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", ...PARIS });
const HOUR = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", ...PARIS });

function format(formatter: Intl.DateTimeFormat, iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : formatter.format(date);
}

/** "Samedi 17 janvier". */
export function formatWeekDay(iso: string): string {
  const day = format(WEEK_DAY, iso);
  return day.charAt(0).toUpperCase() + day.slice(1);
}

/** "17 janvier". */
export function formatDayMonth(iso: string): string {
  return format(DAY_MONTH, iso);
}

/** "11 janv.". */
export function formatShortDay(iso: string): string {
  return format(SHORT_DAY, iso);
}

/** "18:00". */
export function formatHour(iso: string): string {
  return format(HOUR, iso);
}

const DAY_KEY = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...PARIS });

/** The day a moment falls on in France, as "2026-12-23"; empty for a date that cannot be read. */
export function parisDay(iso: string): string {
  return format(DAY_KEY, iso);
}

/** "Aujourd'hui", "Hier", then "17 janvier". `day` is what `parisDay` gives. */
export function formatDayName(day: string, now: Date = new Date()): string {
  const today = parisDay(now.toISOString());
  if (day === today) return fr.dates.today;
  // One calendar day back from the day itself: 24 hours back from now is wrong on the days the clocks change.
  if (day === new Date(Date.parse(today) - DAY_MS).toISOString().slice(0, 10)) return fr.dates.yesterday;
  return formatDayMonth(day);
}

const MINUTE = 60_000;
const HOUR_MS = 60 * MINUTE;
const DAY_MS = 24 * HOUR_MS;

/** "à l'instant", "il y a 3 min", "il y a 5 h", "il y a 4 jours", then the date past a month. */
export function formatAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  // A date slightly ahead of this server's clock is "just now", not a negative delay.
  const elapsed = Math.max(0, now.getTime() - then);
  const { ago } = fr.dates;
  if (elapsed < MINUTE) return ago.now;
  if (elapsed < HOUR_MS) return ago.minutes(Math.floor(elapsed / MINUTE));
  if (elapsed < DAY_MS) return ago.hours(Math.floor(elapsed / HOUR_MS));
  if (elapsed < 30 * DAY_MS) return ago.days(Math.floor(elapsed / DAY_MS));
  return ago.on(formatDay(iso));
}
