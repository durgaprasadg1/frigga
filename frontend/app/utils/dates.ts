/**
 * The API stores dates as UTC midnight. Everything here works in UTC so a
 * "2026-03-19" date shows as 19 March for every user, in every time zone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfUtcToday(now: Date = new Date()): number {
  return Math.floor(now.getTime() / DAY_MS) * DAY_MS;
}

/** ISO timestamp or date string -> "YYYY-MM-DD" for <input type="date">. */
export function toDateInputValue(value?: string): string {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, { timeZone: "UTC" });
}

export function isOverdue(
  loan: { status: string; dueOn: string },
  now: Date = new Date(),
): boolean {
  return loan.status === "ACTIVE" && new Date(loan.dueOn).getTime() < startOfUtcToday(now);
}
