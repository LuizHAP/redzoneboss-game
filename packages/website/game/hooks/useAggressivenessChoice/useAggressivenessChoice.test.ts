import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAggressivenessChoice } from './useAggressivenessChoice';

import { served, setAggressiveness } from '@game/__tests__/mocks/gameActions';

vi.mock(
  '@game/server/actions/games/setAggressiveness',
  () => import('@game/__tests__/mocks/gameActions')
);

const levels = (level: 'conservative' | 'aggressive', fixed = true): GameLevelsView => ({
  home: { level, fixed },
  away: { level: 'balanced', fixed: false },
});

function setup(enabled = true) {
  const onAnswer = vi.fn();
  const hook = renderHook(() =>
    useAggressivenessChoice({ gameId: 'game-1', readSnap: () => 7, onAnswer, enabled })
  );
  return { onAnswer, ...hook };
}

describe('useAggressivenessChoice', () => {
  beforeEach(() => {
    setAggressiveness.mockReset();
  });

  it('calls the action with the held snap and applies an accepted answer', async () => {
    setAggressiveness.mockResolvedValue(
      served({ aggressiveness: levels('aggressive'), appliesFromNextPlay: false })
    );
    const { result, onAnswer } = setup();

    await act(() => result.current.choose('aggressive'));

    expect(setAggressiveness).toHaveBeenCalledWith({
      gameId: 'game-1',
      choice: 'aggressive',
      snap: 7,
    });
    expect(onAnswer).toHaveBeenCalledWith(levels('aggressive'));
    expect(result.current.pending).toBeNull();
    expect(result.current.startsNextPlay).toBe(false);
  });

  it('shows the note when the choice starts on the next play', async () => {
    setAggressiveness.mockResolvedValue(
      served({ aggressiveness: levels('aggressive'), appliesFromNextPlay: true })
    );
    const { result } = setup();

    await act(() => result.current.choose('aggressive'));

    expect(result.current.startsNextPlay).toBe(true);
  });

  it('holds the choice as pending until the server answers', async () => {
    let answer: (value: unknown) => void = () => {};
    setAggressiveness.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result } = setup();

    let done: Promise<void> = Promise.resolve();
    act(() => {
      done = result.current.choose('conservative');
    });
    expect(result.current.pending).toBe('conservative');

    await act(async () => {
      answer(served({ aggressiveness: levels('conservative'), appliesFromNextPlay: false }));
      await done;
    });
    expect(result.current.pending).toBeNull();
  });

  it('keeps the old level and shows the Portuguese error on a refusal', async () => {
    setAggressiveness.mockResolvedValue({ ok: false, error: 'failed' });
    const { result, onAnswer } = setup();

    await act(() => result.current.choose('aggressive'));

    expect(onAnswer).not.toHaveBeenCalled();
    expect(result.current.pending).toBeNull();
    expect(result.current.error).toBe(
      'Não foi possível mudar a agressividade. O nível anterior continua.'
    );
  });

  it('says the game is over when the server does', async () => {
    setAggressiveness.mockResolvedValue({ ok: false, error: 'game_over' });
    const { result } = setup();

    await act(() => result.current.choose('aggressive'));

    expect(result.current.error).toBe('O jogo já terminou.');
  });

  it('applies only the latest of two requests answered out of order', async () => {
    const answers: Array<(value: unknown) => void> = [];
    setAggressiveness.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
    const { result, onAnswer } = setup();

    let first: Promise<void> = Promise.resolve();
    let second: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.choose('aggressive');
      second = result.current.choose('conservative');
    });
    await act(async () => {
      answers[1]!(served({ aggressiveness: levels('conservative'), appliesFromNextPlay: false }));
      await second;
      answers[0]!(served({ aggressiveness: levels('aggressive'), appliesFromNextPlay: false }));
      await first;
    });

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(levels('conservative'));
  });

  it('sends nothing while the control is blocked before the kickoff', async () => {
    const { result } = setup(false);

    await act(() => result.current.choose('aggressive'));

    expect(setAggressiveness).not.toHaveBeenCalled();
  });
});
