import type { GameActionsValue } from './types';

/** The coin in the air, then the result on screen before the kickoff is asked for */
export const COIN_FLIP_MS = 2400;
export const COIN_RESULT_MS = 1600;
/** With reduced motion the coin never flies: the result stays up this long instead */
export const COIN_STILL_MS = 2000;

type CoinTossChoices = Parameters<GameActionsValue['handleCoinTossChoices']>[0];

/**
 * The toss nobody calls: heads is the home team's face, and the winner defers, as NFL teams
 * usually do, so the other team receives. Written in the engine's terms, which are the user's.
 */
export function drawnCoinToss(
  homeTeamId: string,
  userTeamId: string | null,
  random: () => number = Math.random
): CoinTossChoices {
  const homeWins = random() < 0.5;
  const userIsHome = userTeamId === homeTeamId;
  return {
    userCall: null,
    actualResult: homeWins ? 'heads' : 'tails',
    userWonToss: userIsHome ? homeWins : !homeWins,
    decision: 'defer',
  };
}

export function coinTossMs(still: boolean): number {
  return still ? COIN_STILL_MS : COIN_FLIP_MS + COIN_RESULT_MS;
}
