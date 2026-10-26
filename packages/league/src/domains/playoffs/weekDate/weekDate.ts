const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// A playoff week's date, counted in whole weeks from the last game the season has.
export function weekDate(lastDate: string, lastWeek: number, week: number): string {
  return new Date(new Date(lastDate).getTime() + (week - lastWeek) * WEEK_MS).toISOString();
}
