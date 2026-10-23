import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useGameFinishedEvent, type GameFinishedEventParams } from './useGameFinishedEvent';

const trackGameEvent = vi.fn();
vi.mock('@game/lib/analytics/gameAnalytics', () => ({
  trackGameEvent: (...args: unknown[]) => trackGameEvent(...args),
}));

beforeEach(() => trackGameEvent.mockReset());

describe('the game finished event', () => {
  it('counts a game once, when it ends on screen', () => {
    const { rerender } = renderHook(
      (params: GameFinishedEventParams) => useGameFinishedEvent(params),
      {
        initialProps: { gameId: 'game-1', isOver: false, openedFinished: false },
      }
    );
    expect(trackGameEvent).not.toHaveBeenCalled();

    rerender({ gameId: 'game-1', isOver: true, openedFinished: false });
    rerender({ gameId: 'game-1', isOver: true, openedFinished: false });

    expect(trackGameEvent).toHaveBeenCalledTimes(1);
    expect(trackGameEvent).toHaveBeenCalledWith('game_finished', { gameId: 'game-1' });
  });

  it('does not count a game opened after it ended', () => {
    renderHook(() =>
      useGameFinishedEvent({ gameId: 'game-1', isOver: true, openedFinished: true })
    );

    expect(trackGameEvent).not.toHaveBeenCalled();
  });
});
