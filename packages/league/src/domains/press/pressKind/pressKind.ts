import type { PressKind } from '@endzone/shared/types/press';

import { PRESS } from '../pressThresholds/pressThresholds';

export interface GameForPress {
  pointsFor: number;
  pointsAgainst: number;
  /** Wins in a row (positive) or losses in a row (negative), counting this game */
  streakAfter: number;
}

// A tie is read as a loss: the player did not win.
export function pressKind(game: GameForPress): PressKind {
  if (game.streakAfter >= PRESS.STREAK_LENGTH) return 'win_streak';
  if (game.streakAfter <= -PRESS.STREAK_LENGTH) return 'loss_streak';
  const margin = game.pointsFor - game.pointsAgainst;
  if (margin >= PRESS.BLOWOUT_MARGIN) return 'blowout_win';
  if (margin <= -PRESS.BLOWOUT_MARGIN) return 'blowout_loss';
  return margin > 0 ? 'after_win' : 'after_loss';
}
