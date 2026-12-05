import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAggressivenessChoice } from './useAggressivenessChoice';

import { served, setAggressiveness } from '@game/__tests__/mocks/gameActions';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));
vi.mock(
  '@game/server/actions/games/setAggressiveness',
  () => import('@game/__tests__/mocks/gameActions')
);

const levels = (level: 'conservative' | 'aggressive', fixed = true): GameLevelsView => ({
  home: { level, fixed },
  away: { level: 'balanced', fixed: false },
});

function setup(enabled = true, current: GameLevelsView = levels('conservative', false)) {
  const onAnswer = vi.fn();
  const hook = renderHook(() =>
    useAggressivenessChoice({
      gameId: 'game-1',
      readSnap: () => 7,
      onAnswer,
      enabled,
      userSide: 'home',
      current,
      situation: { quarter: 3, scoreDiff: -4 },
    })
  );
  return { onAnswer, ...hook };
}

describe('useAggressivenessChoice', () => {
  beforeEach(() => {
    setAggressiveness.mockReset();
    trackEvent.mockClear();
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
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it('sends nothing while the control is blocked before the kickoff', async () => {
    const { result } = setup(false);

    await act(() => result.current.choose('aggressive'));

    expect(setAggressiveness).not.toHaveBeenCalled();
  });

  it('sends one live_aggressiveness_changed for a fixed level, with the game situation', async () => {
    setAggressiveness.mockResolvedValue(
      served({ aggressiveness: levels('aggressive'), appliesFromNextPlay: false })
    );
    const { result } = setup();

    await act(() => result.current.choose('aggressive'));

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('live_aggressiveness_changed', {
      from: 'auto',
      to: 'aggressive',
      mode: 'manual',
      level: 'aggressive',
      quarter: 3,
      score_diff: -4,
    });
  });

  it('sends the way back to automatic as automatic, from the level that was fixed', async () => {
    setAggressiveness.mockResolvedValue(
      served({ aggressiveness: levels('conservative', false), appliesFromNextPlay: false })
    );
    const { result } = setup(true, levels('aggressive'));

    await act(() => result.current.choose('auto'));

    expect(trackEvent).toHaveBeenCalledWith('live_aggressiveness_changed', {
      from: 'aggressive',
      to: 'auto',
      mode: 'automatic',
      level: 'conservative',
      quarter: 3,
      score_diff: -4,
    });
  });

  it('sends no event for a refusal', async () => {
    setAggressiveness.mockResolvedValue({ ok: false, error: 'failed' });
    const { result } = setup();

    await act(() => result.current.choose('aggressive'));

    expect(trackEvent).not.toHaveBeenCalled();
  });
});
