import { JOIN_ATTEMPT_LIMIT, JOIN_ATTEMPT_WINDOW_MINUTES } from '@endzone/shared/constants/groups';

const MINUTE_MS = 60_000;

export type JoinLockout = { locked: false } | { locked: true; minutes: number };

// The lock lasts while the limit's worth of attempts sit in the window, so it ends when the oldest
// of them leaves it.
export function joinLockout(attempts: Date[], now: Date): JoinLockout {
  const since = now.getTime() - JOIN_ATTEMPT_WINDOW_MINUTES * MINUTE_MS;
  const recent = attempts
    .map((attempt) => attempt.getTime())
    .filter((time) => time > since)
    .sort((a, b) => a - b);

  if (recent.length < JOIN_ATTEMPT_LIMIT) return { locked: false };

  const oldest = recent[recent.length - JOIN_ATTEMPT_LIMIT]!;
  const endsAt = oldest + JOIN_ATTEMPT_WINDOW_MINUTES * MINUTE_MS;
  return { locked: true, minutes: Math.max(1, Math.ceil((endsAt - now.getTime()) / MINUTE_MS)) };
}
