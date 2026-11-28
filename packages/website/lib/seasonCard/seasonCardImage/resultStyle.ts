import type { SeasonCardFinish, SeasonCardFormat } from '@endzone/shared/types/seasonCard';

import { CARD_COLORS } from './cardColors';
import type { ResultStyle } from './types';

const SQUARE_RESULT: Record<SeasonCardFinish, ResultStyle> = {
  champion: { fontSize: 150, color: CARD_COLORS.amber, accent: CARD_COLORS.amber },
  super_bowl: { fontSize: 112, color: CARD_COLORS.white, accent: CARD_COLORS.red },
  conference: { fontSize: 84, color: CARD_COLORS.white, accent: CARD_COLORS.red },
  divisional: { fontSize: 84, color: CARD_COLORS.white, accent: CARD_COLORS.red },
  wild_card: { fontSize: 84, color: CARD_COLORS.white, accent: CARD_COLORS.red },
  missed: { fontSize: 112, color: CARD_COLORS.white, accent: CARD_COLORS.quiet },
};

export function resultStyle(finish: SeasonCardFinish, format: SeasonCardFormat): ResultStyle {
  const square = SQUARE_RESULT[finish];
  return format === 'story' ? { ...square, fontSize: Math.round(square.fontSize * 1.2) } : square;
}
