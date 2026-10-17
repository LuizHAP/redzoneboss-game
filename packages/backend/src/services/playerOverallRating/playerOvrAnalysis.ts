import { deriveAttributes } from '@endzone/engine/roster/attributeGenerator';

import { POSITION_WEIGHTS } from './config';
import type { OVRCalculationResult } from './types';

/**
 * One player's OVR analysis: the card's OVR, and each attribute the game plays them with, weighed
 * as the position weighs it. Attributes the game doesn't derive aren't listed, so none reads a
 * made-up default.
 */
export function playerOvrAnalysis(player: {
  id: string;
  position: string;
  overallRating: number;
}): OVRCalculationResult {
  const weights = POSITION_WEIGHTS[player.position] ?? {};
  const { attributes } = deriveAttributes(player.id, player.position, player.overallRating);
  return {
    overallRating: player.overallRating,
    breakdown: Object.entries(attributes).map(([attributeName, value]) => {
      const weight = weights[attributeName] ?? 0;
      return { attributeName, value, weight, contribution: value * weight };
    }),
  };
}
