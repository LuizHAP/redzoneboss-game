import { vi } from 'vitest';

import type { GameInitialization } from '@game/lib/gamePlay/types';

// Stands in for every live game action module: `vi.mock(<action module>, () => import(this))`.
export const kickoff = vi.fn();
export const playSnap = vi.fn();
export const finishGame = vi.fn();
export const readLiveState = vi.fn();
export const setAggressiveness = vi.fn();

export const served = <Data>(data: Data) => ({ ok: true as const, data });

export const freshGame: GameInitialization = {
  weekGames: [],
  currentWeek: 1,
  finishedGame: null,
  liveGame: null,
};

// A play as the play action answers it, the parts a test leaves out empty.
export const servedPlay = (data: object) =>
  served({ followUps: [], week: [], nextSnap: null, ...data });
