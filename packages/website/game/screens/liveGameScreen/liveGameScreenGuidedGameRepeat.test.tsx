import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { freshGame } from '@game/__tests__/mocks/gameActions';
import { renderGuidedLiveGame } from '@game/__tests__/mocks/guidedGameScreen/renderGuidedLiveGame';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/me/finishGuidedGame', () => ({ finishGuidedGame: vi.fn() }));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const boxScore = (totalYards: number) => ({
  totalYards,
  passingYards: 0,
  rushingYards: 0,
  turnovers: 0,
  firstDowns: 0,
  fieldGoalsMade: 0,
  fieldGoalsAttempted: 0,
  possessions: 0,
  punts: 0,
});

const finished = {
  ...freshGame,
  finishedGame: {
    homeScore: 17,
    awayScore: 7,
    quarter: 4,
    boxScore: { home: boxScore(362), away: boxScore(254) },
  },
};

describe('the guided first game shows once', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const method of ['log', 'warn', 'error'] as const)
      vi.mocked(console[method]).mockRestore();
  });

  it('shows nothing to a done account, whose game runs and pauses as before', async () => {
    const game = await renderGuidedLiveGame({ guidedGame: 'done' });
    await game.advance(2_000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(game.server.playSnaps()[0]).toBe(1);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true }));
    });
    const asked = game.server.requests.length;
    await game.advance(10_000);
    expect(game.server.requests.length).toBeLessThanOrEqual(asked + 1);
    expect(document.querySelector('[data-guided-game-target="snap"]')).toHaveTextContent('PLAY');
    expect(game.finishGuidedGame).not.toHaveBeenCalled();
  });

  it('shows nothing on a game opened finished, even to a due account', async () => {
    const game = await renderGuidedLiveGame({ guidedGame: 'due', initialization: finished });
    await game.advance(2_000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(game.finishGuidedGame).not.toHaveBeenCalled();
  });

  it('shows nothing on a watched game', async () => {
    const game = await renderGuidedLiveGame({ guidedGame: 'due', watched: true });
    await game.advance(2_000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(game.server.playSnaps()[0]).toBe(1);
    expect(game.finishGuidedGame).not.toHaveBeenCalled();
  });

  it('shows the trail again after the kickoff to an account that asked for it in Help', async () => {
    await renderGuidedLiveGame({ guidedGame: 'replay' });

    expect(screen.getByRole('dialog', { name: 'O snap' })).toHaveTextContent('1 de 4');
  });
});
