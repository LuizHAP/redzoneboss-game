import type { GuidedGameState } from '@endzone/database/schema/users';
import { act, render } from '@testing-library/react';
import { vi } from 'vitest';

import { freshGame } from '../gameActions';
import { AWAY, HOME } from '../liveGameHarness/liveGameHarness';
import { snapCheckingServer } from '../snapCheckingServer/snapCheckingServer';

import { LiveGameBroadcast } from '@game/components/liveGameUi/liveGameBroadcast';
import { COIN_FLIP_MS, COIN_RESULT_MS } from '@game/lib/gamePlay/coinToss';
import type { GameInitialization } from '@game/lib/gamePlay/types';
import { LiveGameScreen } from '@game/screens/liveGameScreen/liveGameScreen';
import { finishGuidedGame } from '@game/server/actions/me/finishGuidedGame';

// The test file mocks the game's server actions, next/navigation, finishGuidedGame and trackEvent
// (vi.mock is hoisted only in the file that calls it); this renders the real live game on them.

const STEP_MS = 25;

/** A game the server already played to snap 5, as the page hands it when reopened. */
export const reopenedAtSnap5: GameInitialization = {
  ...freshGame,
  liveGame: {
    gameState: {
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: '12:40',
      down: 1,
      distance: 10,
      yardLine: 30,
      possession: 'home',
      isCompleted: false,
      homeTimeouts: 3,
      awayTimeouts: 3,
      homeByQuarter: [0, 0, 0, 0, 0],
      awayByQuarter: [0, 0, 0, 0, 0],
    },
    nextDown: { down: 1, distance: 10, yardLine: 30, possession: 'home', fieldPosition: 'Own 30' },
    plays: [],
    week: [],
    nextSnap: 5,
  } as unknown as GameInitialization['liveGame'],
};

const STADIUM = { id: 'stadium-1', name: 'Lambeau Field', city: 'Green Bay' };

/** The player's own live game, or with `watched` the watch page's broadcast, which has no state. */
export async function renderGuidedLiveGame({
  guidedGame,
  initialization = freshGame,
  watched = false,
}: {
  guidedGame: GuidedGameState;
  initialization?: GameInitialization;
  watched?: boolean;
}) {
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(finishGuidedGame).mockReset().mockResolvedValue({ ok: true, data: null });
  const server = snapCheckingServer({
    start: initialization.liveGame?.nextSnap ?? 0,
  });

  const advance = async (ms: number) => {
    for (let elapsed = 0; elapsed < ms; elapsed += STEP_MS) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(Math.min(STEP_MS, ms - elapsed));
      });
    }
  };

  const view = render(
    watched ? (
      <LiveGameBroadcast
        gameId="user-game"
        homeTeam={HOME}
        awayTeam={AWAY}
        stadium={STADIUM}
        userTeamId={null}
        initialization={initialization}
        spectator={{ onLeave: vi.fn(), leaveLabel: 'Back to the round' }}
      />
    ) : (
      <LiveGameScreen
        gameId="user-game"
        homeTeam={HOME}
        awayTeam={AWAY}
        stadium={STADIUM}
        userTeamId={HOME.id}
        initialization={initialization}
        guidedGame={guidedGame}
      />
    )
  );
  const ceremony = initialization.liveGame === null && initialization.finishedGame === null;
  await advance(ceremony ? COIN_FLIP_MS + COIN_RESULT_MS + 500 : 100);

  return { ...view, server, advance, finishGuidedGame: vi.mocked(finishGuidedGame) };
}
