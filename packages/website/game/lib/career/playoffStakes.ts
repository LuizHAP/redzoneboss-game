import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { nextRound } from '@endzone/shared/utils/playoffWeeks';

// What a playoff game is worth, under the matchup.
export function playoffStakes(round: PlayoffRound): string {
  const next = nextRound(round);
  if (next === null) return 'Win and you are the champion';
  if (next === 'super_bowl') return 'Win and you play the Super Bowl';
  return `Win or go home · the winner plays in the ${ROUND_NAMES[next]}`;
}
