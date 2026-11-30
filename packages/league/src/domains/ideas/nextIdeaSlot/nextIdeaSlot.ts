import { IDEAS_PER_WEEK, IDEAS_WINDOW_DAYS } from '@endzone/shared/constants/ideas';

const DAY_MS = 24 * 60 * 60 * 1000;

// createdAts: the account's idea dates inside the window, ascending.
export function nextIdeaSlot(createdAts: string[]): string | null {
  if (createdAts.length < IDEAS_PER_WEEK) {
    return null;
  }
  const oldestCounted = new Date(createdAts[createdAts.length - IDEAS_PER_WEEK]!);
  return new Date(oldestCounted.getTime() + IDEAS_WINDOW_DAYS * DAY_MS).toISOString();
}
