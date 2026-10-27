import type { WatchedRound } from '@endzone/league/services/watchGame/types';

export function joinedAt(round: Pick<WatchedRound, 'revealedUntil' | 'complete'>) {
  if (round.complete) return 'final';
  return round.revealedUntil === 0 ? 'kickoff' : 'in_progress';
}
