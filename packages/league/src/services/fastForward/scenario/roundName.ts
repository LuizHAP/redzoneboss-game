import type { PlayoffRound } from '@endzone/shared/types/season';

const ROUND_NAMES: Record<PlayoffRound, string> = {
  wild_card: 'Wild Card',
  divisional: 'Divisional',
  conference: 'Final de conferência',
  super_bowl: 'Super Bowl',
};

export function roundName(round: PlayoffRound): string {
  return ROUND_NAMES[round];
}
