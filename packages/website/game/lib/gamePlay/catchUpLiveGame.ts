import type { EnginePlayContext } from './enginePlayContext';
import { readLiveGame } from './readLiveGame';
import { reopenedGameState } from './reopenedGame';
import type { TeamInfo } from './types';

const STALE_GAME_MESSAGE = 'This game moved on in another window. Reload the page to continue.';

/**
 * Brings the game to where the server has it after the server refused a snap. When the game
 * can't be read, the next continue reads it again before any snap, so a refused number is never
 * resent.
 */
export async function catchUpLiveGame(
  ctx: Pick<EnginePlayContext, 'setState' | 'snapRef' | 'prefetchRef' | 'resyncRef'>,
  game: { gameId: string; homeTeam: TeamInfo; awayTeam: TeamInfo },
  after: 'paused' | 'playing'
): Promise<boolean> {
  const { setState, snapRef, prefetchRef, resyncRef } = ctx;
  const { gameId, homeTeam, awayTeam } = game;
  const saved = await readLiveGame(gameId);
  // A new game started while this one was read
  if (after === 'playing' && resyncRef?.current === false) return false;
  if (saved === null) {
    if (resyncRef) resyncRef.current = true;
    setState((prev) => ({ ...prev, isPaused: true, playError: STALE_GAME_MESSAGE }));
    return false;
  }
  snapRef.current = saved.nextSnap;
  if (prefetchRef) prefetchRef.current = null;
  if (resyncRef) resyncRef.current = false;
  setState((prev) => ({
    ...prev,
    ...reopenedGameState(gameId, homeTeam, awayTeam, saved, prev.backgroundGames),
    ...(after === 'playing' ? { isPaused: prev.isPaused } : {}),
  }));
  return true;
}
