import type { TradeGap } from '@endzone/shared/types/trade';

import { valueToTeam } from '../playerValue/playerValue';
import { ACCEPT_MARGIN, CLOSE_RATIO } from '../tradeThresholds/tradeThresholds';
import type { TradeRosterPlayer } from '../types';

export type TradeAnswer = { accepts: true } | { accepts: false; gap: TradeGap };

export function tradeAnswer(receivedValue: number, givenValue: number): TradeAnswer {
  if (receivedValue <= 0) return { accepts: false, gap: 'far' };
  const ratio = givenValue <= 0 ? Infinity : receivedValue / (givenValue * ACCEPT_MARGIN);
  if (ratio >= 1) return { accepts: true };
  return { accepts: false, gap: ratio >= CLOSE_RATIO ? 'close' : 'far' };
}

// The answer of the team that receives `received` and gives `given`, by its own roster.
export function answerFor(
  team: TradeRosterPlayer[],
  received: TradeRosterPlayer[],
  given: TradeRosterPlayer[],
  minimumSalary: number
): TradeAnswer {
  const sum = (players: TradeRosterPlayer[]) =>
    players.reduce((total, player) => total + valueToTeam(player, team, minimumSalary), 0);
  return tradeAnswer(sum(received), sum(given));
}
