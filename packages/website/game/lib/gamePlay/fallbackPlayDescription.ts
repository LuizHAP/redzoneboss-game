import type { LivePlay } from './types';

import { isPresent } from '@/lib/isPresent';

/** A line for a play the server sent without a description, in the live log's voice. */
export function fallbackPlayDescription(
  { playType, result, yardsGained, distance, points }: LivePlay,
  teamAbbr: string,
  playerName: string | undefined
): string {
  // Scoring plays
  if (points > 0) {
    if (playType === 'field_goal') {
      // FIX: Backend returns 'field_goal' for successful field goals, not 'field_goal_good'
      return `${result === 'field_goal' ? 'Field goal is GOOD!' : 'Field goal is NO GOOD!'}`;
    }
    // Touchdown with player name
    if (isPresent(playerName)) {
      return `${playerName} (${teamAbbr}) scores a TOUCHDOWN!`;
    }
    return `${teamAbbr} scores a TOUCHDOWN!`;
  }

  // Punt
  if (playType === 'punt') {
    return `${teamAbbr} punts ${yardsGained} yards`;
  }

  // Field goal miss
  if (playType === 'field_goal') {
    return `Field goal is NO GOOD`;
  }

  // Regular plays - use player name if available
  if (playType === 'run') {
    const runVariations =
      yardsGained <= 0
        ? [`stuffed for no gain`, `tackled in the backfield`, `stopped for a loss`]
        : yardsGained <= 3
          ? [
              `runs for ${yardsGained} yards`,
              `short gain of ${yardsGained} yards`,
              `pushes forward for ${yardsGained} yards`,
            ]
          : yardsGained <= 10
            ? [
                `runs for ${yardsGained} yards`,
                `rushes for ${yardsGained} yards`,
                `finds a hole for ${yardsGained} yards`,
              ]
            : [
                `breaks loose for ${yardsGained} yards!`,
                `big run of ${yardsGained} yards!`,
                `explodes through for ${yardsGained} yards!`,
              ];

    const baseDesc = runVariations[Math.floor(Math.random() * runVariations.length)];
    if (isPresent(playerName)) {
      return `${playerName} (${teamAbbr}) ${baseDesc}${yardsGained >= distance && yardsGained > 0 ? ' - FIRST DOWN!' : ''}`;
    }
    return `${teamAbbr} ${baseDesc}${yardsGained >= distance && yardsGained > 0 ? ' - FIRST DOWN!' : ''}`;
  } else if (playType === 'pass') {
    if (result === 'incomplete') {
      const incompleteVariations = [
        'pass incomplete',
        'pass falls incomplete',
        'overthrown, incomplete',
      ];
      if (isPresent(playerName)) {
        return `${playerName} (${teamAbbr}) ${incompleteVariations[Math.floor(Math.random() * incompleteVariations.length)]}`;
      }
      return `${teamAbbr} ${incompleteVariations[Math.floor(Math.random() * incompleteVariations.length)]}`;
    } else if (yardsGained <= 0) {
      if (isPresent(playerName)) {
        return `${playerName} (${teamAbbr}) sacked for ${Math.abs(yardsGained)}`;
      }
      return `${teamAbbr} sacked for ${Math.abs(yardsGained)}`;
    } else {
      const passVariations =
        yardsGained <= 10
          ? [
              `complete for ${yardsGained} yards`,
              `short pass for ${yardsGained} yards`,
              `finds receiver for ${yardsGained} yards`,
            ]
          : yardsGained <= 20
            ? [
                `complete for ${yardsGained} yards`,
                `connects for ${yardsGained} yards`,
                `pass complete for ${yardsGained} yards`,
              ]
            : [
                `deep pass complete for ${yardsGained} yards!`,
                `bombs it for ${yardsGained} yards!`,
                `huge gain of ${yardsGained} yards!`,
              ];

      const baseDesc = passVariations[Math.floor(Math.random() * passVariations.length)];
      if (isPresent(playerName)) {
        return `${playerName} (${teamAbbr}) ${baseDesc}${yardsGained >= distance ? ' - FIRST DOWN!' : ''}`;
      }
      return `${teamAbbr} ${baseDesc}${yardsGained >= distance ? ' - FIRST DOWN!' : ''}`;
    }
  }

  return `${teamAbbr} ${playType}: ${yardsGained} yards`;
}
