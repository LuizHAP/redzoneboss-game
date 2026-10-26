import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import type { PlayoffFinish } from '@endzone/shared/types/season';

export function playoffFinishLabel(finish: PlayoffFinish | 'missed'): string {
  if (finish === 'champion') return 'Super Bowl champions';
  if (finish === 'missed') return 'Missed the playoffs';
  if (finish === 'super_bowl') return 'Lost the Super Bowl';
  return `Out in the ${ROUND_NAMES[finish]}`;
}
