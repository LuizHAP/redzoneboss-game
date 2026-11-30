import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  renderGuidedLiveGame,
  reopenedAtSnap5,
} from '@game/__tests__/mocks/guidedGameScreen/renderGuidedLiveGame';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/me/finishGuidedGame', () => ({ finishGuidedGame: vi.fn() }));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const press = (key: string) =>
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const lit = (step: string) =>
  Array.from(document.querySelectorAll(`[data-guided-game-target="${step}"]`));
const snapButton = () =>
  document.querySelector('[data-guided-game-target="snap"]') as HTMLButtonElement;

describe('the guided first game on the live game screen', () => {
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

  it('holds the game after the kickoff, walks the four steps and plays on Jogar', async () => {
    const game = await renderGuidedLiveGame({ guidedGame: 'due' });

    expect(screen.getByRole('dialog', { name: 'O snap' })).toHaveTextContent('1 de 4');
    expect(snapButton()).toHaveTextContent('PLAY');
    await game.advance(10_000);
    expect(game.server.requests.map(({ action }) => action)).toEqual(['kickoff']);

    document.documentElement.requestFullscreen = vi.fn();
    press(' ');
    press('f');
    press('1');
    await game.advance(10_000);
    expect(game.server.requests).toHaveLength(1);
    expect(document.documentElement.requestFullscreen).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'O snap' })).toBeInTheDocument();

    click('Próximo');
    expect(screen.getByRole('dialog', { name: 'A jogada' })).toHaveTextContent('2 de 4');
    expect(lit('play_call')).toContain(screen.getByTestId('caption-text'));
    expect(lit('play_call')).toContain(screen.getByTestId('caption-chip'));
    click('Próximo');
    expect(screen.getByRole('dialog', { name: 'O 4th down' })).toBeInTheDocument();
    expect(lit('fourth_down')).toEqual([screen.getByTestId('down-chip')]);
    click('Próximo');
    expect(screen.getByRole('dialog', { name: 'A velocidade' })).toBeInTheDocument();
    expect(lit('speed')).toEqual([screen.getByRole('button', { name: /^Speed:/ })]);

    click('Jogar');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(game.finishGuidedGame).toHaveBeenCalledOnce();
    await game.advance(2_000);
    expect(game.server.playSnaps()[0]).toBe(1);
  });

  it('shows the trail at once on a game reopened in the middle, and leaves it paused', async () => {
    const game = await renderGuidedLiveGame({ guidedGame: 'due', initialization: reopenedAtSnap5 });

    expect(screen.getByRole('dialog', { name: 'O snap' })).toBeInTheDocument();
    click('Próximo');
    click('Próximo');
    click('Próximo');
    click('Jogar');
    await game.advance(5_000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(game.server.playSnaps()).toEqual([]);
    expect(snapButton()).toHaveTextContent('PLAY');
  });

  it('closes on Pular and plays on, storing the trail done', async () => {
    const game = await renderGuidedLiveGame({ guidedGame: 'due' });
    click('Próximo');

    click('Pular');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(game.finishGuidedGame).toHaveBeenCalledOnce();
    await game.advance(2_000);
    expect(game.server.playSnaps()[0]).toBe(1);
  });

  it('closes on ESC without opening the pause menu', async () => {
    const game = await renderGuidedLiveGame({ guidedGame: 'due' });
    click('Próximo');
    click('Próximo');

    press('Escape');
    await game.advance(2_000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Game Paused')).not.toBeInTheDocument();
    expect(game.finishGuidedGame).toHaveBeenCalledOnce();
    expect(game.server.playSnaps()[0]).toBe(1);
  });

  it.each([
    {
      save: 'refused',
      answer: () => Promise.resolve({ ok: false as const, error: 'failed' as const }),
    },
    { save: 'thrown', answer: () => Promise.reject(new Error('offline')) },
  ])('plays on with no message when the save is $save', async ({ answer }) => {
    const game = await renderGuidedLiveGame({ guidedGame: 'due' });
    game.finishGuidedGame.mockImplementation(answer);
    for (let step = 0; step < 3; step += 1) click('Próximo');

    click('Jogar');
    await game.advance(2_000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(game.server.playSnaps()[0]).toBe(1);
    expect(screen.queryByText(/não deu certo|error/i)).not.toBeInTheDocument();
  });

  it('sends the five events of a finished showing, in order', async () => {
    vi.mocked(trackEvent).mockClear();
    await renderGuidedLiveGame({ guidedGame: 'due' });
    for (let step = 0; step < 3; step += 1) click('Próximo');

    click('Jogar');

    expect(
      (vi.mocked(trackEvent).mock.calls as unknown as [string, { step_number?: number }][])
        .filter(([event]) => event.startsWith('tutorial_'))
        .map(([event, properties]) => [event, properties.step_number])
    ).toEqual([
      ['tutorial_shown', undefined],
      ['tutorial_step_completed', 1],
      ['tutorial_step_completed', 2],
      ['tutorial_step_completed', 3],
      ['tutorial_step_completed', 4],
    ]);
  });
});
