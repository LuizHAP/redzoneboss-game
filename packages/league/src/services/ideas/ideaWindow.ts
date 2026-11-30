import { IDEAS_WINDOW_DAYS } from '@endzone/shared/constants/ideas';

const DAY_MS = 24 * 60 * 60 * 1000;

export function ideaWindowStart(now: Date): Date {
  return new Date(now.getTime() - IDEAS_WINDOW_DAYS * DAY_MS);
}
