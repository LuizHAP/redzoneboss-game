import type {
  CoachChoice,
  GameLevelsView,
} from '@endzone/league/services/teamAggressiveness/types';

import { callGameAction } from '@game/lib/gamePlay/callGameAction';
import { setAggressiveness } from '@game/server/actions/games/setAggressiveness';

export type SavedChoice =
  | { kind: 'saved'; aggressiveness: GameLevelsView; appliesFromNextPlay: boolean }
  | { kind: 'refused'; gameOver: boolean };

export async function saveAggressivenessChoice(
  gameId: string,
  choice: CoachChoice,
  snap: number | null
): Promise<SavedChoice> {
  try {
    const result = await callGameAction(() =>
      setAggressiveness({ gameId, choice, ...(snap === null ? {} : { snap }) })
    );
    if (result.ok) return { kind: 'saved', ...result.data };
    return { kind: 'refused', gameOver: result.error === 'game_over' };
  } catch (error) {
    console.error('[GamePlay] Could not save the aggressiveness choice:', error);
    return { kind: 'refused', gameOver: false };
  }
}
