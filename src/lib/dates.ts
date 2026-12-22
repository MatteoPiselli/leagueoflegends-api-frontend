const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/** "22 décembre 2026", in French time whatever the server's time zone. */
export function formatDay(iso: string): string {
  return format(DAY, iso);
}

const PARIS = { timeZone: "Europe/Paris" } as const;
const WEEK_DAY = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", ...PARIS });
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

/** "11 janv.". */
export function formatShortDay(iso: string): string {
  return format(SHORT_DAY, iso);
}

/** "18:00". */
export function formatHour(iso: string): string {
  return format(HOUR, iso);
}
