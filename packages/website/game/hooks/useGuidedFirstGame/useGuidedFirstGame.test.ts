import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { UseGuidedFirstGameParams } from './types';
import { useGuidedFirstGame } from './useGuidedFirstGame';

import { trackEvent } from '@/lib/analytics/trackEvent';

// A plain function around the spy: Vitest's spies handle any promise they return, which would hide
// a rejection the hook leaves unhandled.
const save = vi.hoisted(() => ({
  calls: vi.fn(),
  answer: (): Promise<unknown> => Promise.resolve({ ok: true, data: null }),
}));
const finishGuidedGame = save.calls;
vi.mock('@game/server/actions/me/finishGuidedGame', () => ({
  finishGuidedGame: () => {
    save.calls();
    return save.answer();
  },
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const inPlay: UseGuidedFirstGameParams = {
  guidedGame: 'due',
  startsWithCeremony: true,
  ceremonyPhase: 'none',
  isPlaying: true,
  isGameOver: false,
  openedFinished: false,
  resumeGame: vi.fn(),
};

const renderGuide = (params: Partial<UseGuidedFirstGameParams> = {}) =>
  renderHook((props: UseGuidedFirstGameParams) => useGuidedFirstGame(props), {
    initialProps: { ...inPlay, resumeGame: vi.fn(), ...params },
  });

const press = (action: () => void, times = 1) => {
  for (let i = 0; i < times; i += 1) act(action);
};

describe('useGuidedFirstGame', () => {
  beforeEach(() => {
    save.calls.mockReset();
    vi.mocked(trackEvent).mockReset();
    save.answer = () => Promise.resolve({ ok: true, data: null });
  });

  it('holds the first snap during the ceremony and opens once the game is in play', () => {
    const { result, rerender } = renderGuide({ ceremonyPhase: 'coin_toss', isPlaying: false });
    expect(result.current).toMatchObject({ holdFirstSnap: true, open: false });

    rerender({ ...inPlay, ceremonyPhase: 'kickoff_result', isPlaying: false });
    expect(result.current.open).toBe(false);

    rerender(inPlay);
    expect(result.current).toMatchObject({ holdFirstSnap: true, open: true, stepNumber: 1 });
  });

  it.each([{ guidedGame: 'done' as const }, { guidedGame: undefined }])(
    'never holds nor opens for $guidedGame',
    ({ guidedGame }) => {
      const { result } = renderGuide({ guidedGame });
      expect(result.current).toMatchObject({ holdFirstSnap: false, open: false });
    }
  );

  it.each([{ isGameOver: true }, { openedFinished: true }])(
    'stays closed on a game that is over ($isGameOver$openedFinished)',
    (params) => {
      expect(renderGuide(params).result.current.open).toBe(false);
    }
  );

  it('moves between the four steps with next and back', () => {
    const { result } = renderGuide();
    press(() => result.current.back());
    expect(result.current.stepNumber).toBe(1);

    press(() => result.current.next(), 3);
    expect(result.current.stepNumber).toBe(4);
    press(() => result.current.back());
    expect(result.current.stepNumber).toBe(3);
  });

  it('closes on the last step, resumes the game once and stores the trail done', () => {
    const { result } = renderGuide();

    press(() => result.current.next(), 4);

    expect(result.current).toMatchObject({ open: false, holdFirstSnap: false });
    expect(finishGuidedGame).toHaveBeenCalledOnce();
  });

  it.each([
    { startsWithCeremony: true, resumes: 1 },
    { startsWithCeremony: false, resumes: 0 },
  ])(
    'resumes the game on close only after a ceremony ($startsWithCeremony)',
    ({ startsWithCeremony, resumes }) => {
      const resumeGame = vi.fn();
      const { result } = renderGuide({ startsWithCeremony, resumeGame });

      press(() => result.current.next(), 4);

      expect(resumeGame).toHaveBeenCalledTimes(resumes);
      expect(finishGuidedGame).toHaveBeenCalledOnce();
    }
  );

  it.each([1, 2, 3, 4])('skips from step %i: closes, resumes once and saves once', (step) => {
    const resumeGame = vi.fn();
    const { result } = renderGuide({ resumeGame });
    press(() => result.current.next(), step - 1);

    press(() => result.current.skip());

    expect(result.current).toMatchObject({ open: false, holdFirstSnap: false });
    expect(resumeGame).toHaveBeenCalledOnce();
    expect(finishGuidedGame).toHaveBeenCalledOnce();
  });

  it('closes with no unhandled rejection when the save throws', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    save.answer = () => Promise.reject(new Error('offline'));
    const { result } = renderGuide();

    press(() => result.current.skip());
    await new Promise((resolve) => setTimeout(resolve, 20));
    process.off('unhandledRejection', unhandled);

    expect(result.current.open).toBe(false);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it('stores nothing and resumes nothing when the page is left with the trail open', () => {
    const resumeGame = vi.fn();
    const first = renderGuide({ resumeGame });
    press(() => first.result.current.next(), 2);

    first.unmount();
    expect(finishGuidedGame).not.toHaveBeenCalled();
    expect(resumeGame).not.toHaveBeenCalled();

    expect(renderGuide().result.current).toMatchObject({ open: true, stepNumber: 1 });
  });

  describe('its events', () => {
    const tutorialEvents = () =>
      (vi.mocked(trackEvent).mock.calls as unknown as [string, object?][]).filter(([event]) =>
        event.startsWith('tutorial_')
      );
    const completed = (stepNumber: number, replay = false) => [
      'tutorial_step_completed',
      {
        tutorial: 'first_game',
        step: ['snap', 'play_call', 'fourth_down', 'speed'][stepNumber - 1],
        step_number: stepNumber,
        steps_total: 4,
        replay,
      },
    ];

    it('sends one shown and four steps for a finished showing', () => {
      const { result } = renderGuide();

      press(() => result.current.next(), 4);

      expect(tutorialEvents()).toEqual([
        ['tutorial_shown', { tutorial: 'first_game', replay: false }],
        completed(1),
        completed(2),
        completed(3),
        completed(4),
      ]);
    });

    it('sends the step it was skipped on, and nothing for Voltar or a step done again', () => {
      const { result } = renderGuide();
      press(() => result.current.next(), 2);
      press(() => result.current.back());
      press(() => result.current.next());

      press(() => result.current.skip());

      expect(tutorialEvents()).toEqual([
        ['tutorial_shown', { tutorial: 'first_game', replay: false }],
        completed(1),
        completed(2),
        [
          'tutorial_skipped',
          { tutorial: 'first_game', step: 'fourth_down', step_number: 3, replay: false },
        ],
      ]);
    });

    it('marks every event of a replay', () => {
      const { result } = renderGuide({ guidedGame: 'replay' });

      press(() => result.current.next());
      press(() => result.current.skip());

      expect(tutorialEvents().map(([, properties]) => properties)).toEqual([
        expect.objectContaining({ replay: true }),
        expect.objectContaining({ replay: true }),
        expect.objectContaining({ replay: true }),
      ]);
    });

    it('sends nothing before the trail opens', () => {
      const { rerender } = renderGuide({ ceremonyPhase: 'coin_toss', isPlaying: false });
      expect(tutorialEvents()).toEqual([]);

      rerender(inPlay);

      expect(tutorialEvents()).toEqual([
        ['tutorial_shown', { tutorial: 'first_game', replay: false }],
      ]);
    });

    it('sends shown once under StrictMode when the trail opens at mount', () => {
      renderHook(() => useGuidedFirstGame({ ...inPlay, startsWithCeremony: false }), {
        wrapper: StrictMode,
      });

      expect(tutorialEvents()).toEqual([
        ['tutorial_shown', { tutorial: 'first_game', replay: false }],
      ]);
    });
  });
});
