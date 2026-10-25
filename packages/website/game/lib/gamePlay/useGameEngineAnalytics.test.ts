import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useGameEngine } from './useGameEngine';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));
vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));

describe("the live game's controls in the analytics", () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    trackEvent.mockClear();
  });

  it('counts a pause, a speed change and the coach taking the 4th downs, then giving them back', () => {
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.actions.pauseGame());
    act(() => result.current.actions.setSimulationSpeed('instant'));
    act(() => result.current.actions.toggleAiDecisionMaker());
    act(() => result.current.actions.toggleAiDecisionMaker());

    expect(trackEvent.mock.calls).toEqual([
      ['live_paused'],
      ['live_speed_changed', { speed: 'instant' }],
      ['live_coach_decides_toggled', { enabled: true }],
      ['live_coach_decides_toggled', { enabled: false }],
    ]);
  });

  it("counts the player's answer to a 4th-down prompt, letting the coach decide included", () => {
    const { result } = renderHook(() => useGameEngine());

    act(() => result.current.actions.submitDecision('go_for_it'));
    act(() => result.current.actions.submitDecision('auto'));
    act(() => result.current.actions.submitDecision('timeout'));

    expect(trackEvent.mock.calls).toEqual([
      ['fourth_down_decision', { decision: 'go_for_it' }],
      ['fourth_down_decision', { decision: 'auto' }],
    ]);
  });
});
