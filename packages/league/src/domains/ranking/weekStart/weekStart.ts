const DAY_MS = 24 * 60 * 60 * 1000;

// The Monday 00:00 UTC on or before the given moment.
export function weekStart(moment: Date): Date {
  const midnight = Date.UTC(moment.getUTCFullYear(), moment.getUTCMonth(), moment.getUTCDate());
  const sinceMonday = (new Date(midnight).getUTCDay() + 6) % 7;
  return new Date(midnight - sinceMonday * DAY_MS);
}

export function nextWeekStart(moment: Date): Date {
  return new Date(weekStart(moment).getTime() + 7 * DAY_MS);
}
