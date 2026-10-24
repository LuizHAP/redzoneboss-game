import type { WelcomeState } from './types';

const RANK: Record<WelcomeState, number> = {
  sending: 0,
  sent: 1,
  delayed: 2,
  delivered: 3,
  bounced: 4,
  complained: 4,
  failed: 4,
};

/**
 * Whether a reported state replaces the stored one. Events can arrive out of order, so a state
 * only moves forward, and a final one (bounced, complained, failed) is never replaced.
 */
export function movesForward(stored: WelcomeState, reported: WelcomeState): boolean {
  return RANK[reported] > RANK[stored];
}
