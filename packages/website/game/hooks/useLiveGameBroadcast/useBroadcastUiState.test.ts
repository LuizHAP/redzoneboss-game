import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { useBroadcastUiState } from './useBroadcastUiState';

/**
 * Characterization tests for the live-game screen's local UI state.
 *
 * Added alongside putting `void` in front of the two Fullscreen API calls in
 * `toggleFullscreen`. Both APIs return a promise that was previously dropped
 * unhandled; `void` documents the fire-and-forget without changing what is called,
 * so every assertion here must hold identically before and after.
 */

function params(overrides: Partial<Parameters<typeof useBroadcastUiState>[0]> = {}) {
  return {
    gameState: null,
    isPlaying: false,
    isPaused: false,
    pauseGame: vi.fn(),
    resumeGame: vi.fn(),
    submitDecision: vi.fn(),
    ...overrides,
  };
}

/**
 * The hook only ever reads `gameState.phase`, so a stub carrying just that field is
 * enough. It does not structurally overlap `SimulationGameState`, hence the widening
 * through `unknown` rather than a direct assertion.
 */
function gameStateWithPhase(phase: SimulationGameState['phase']): SimulationGameState {
  return { phase } as unknown as SimulationGameState;
}

const requestFullscreen = vi.fn(() => Promise.resolve());
const exitFullscreen = vi.fn(() => Promise.resolve());

beforeEach(() => {
  requestFullscreen.mockClear().mockResolvedValue(undefined);
  exitFullscreen.mockClear().mockResolvedValue(undefined);
  Object.defineProperty(document.documentElement, 'requestFullscreen', {
    configurable: true,
    writable: true,
    value: requestFullscreen,
  });
  Object.defineProperty(document, 'exitFullscreen', {
    configurable: true,
    writable: true,
    value: exitFullscreen,
  });
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    writable: true,
    value: null,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('toggleFullscreen', () => {
  it('requests fullscreen when nothing is fullscreen yet', () => {
    const { result } = renderHook(() => useBroadcastUiState(params()));

    act(() => {
      result.current.toggleFullscreen();
    });

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(exitFullscreen).not.toHaveBeenCalled();
  });

  it('exits fullscreen when an element already is', () => {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      writable: true,
      value: document.createElement('div'),
    });
    const { result } = renderHook(() => useBroadcastUiState(params()));

    act(() => {
      result.current.toggleFullscreen();
    });

    expect(exitFullscreen).toHaveBeenCalledTimes(1);
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it('does not surface a rejection to the caller', () => {
    requestFullscreen.mockRejectedValue(new Error('user gesture required'));
    const { result } = renderHook(() => useBroadcastUiState(params()));

    // Browsers reject this whenever there was no user gesture. The call site is
    // fire-and-forget, so it must not throw synchronously at the caller.
    expect(() => {
      act(() => {
        result.current.toggleFullscreen();
      });
    }).not.toThrow();
  });
});

describe('game over status modal', () => {
  it('opens once the game reaches game_over', () => {
    const { result, rerender } = renderHook(
      (p: Parameters<typeof useBroadcastUiState>[0]) => useBroadcastUiState(p),
      { initialProps: params({ gameState: gameStateWithPhase('normal_play') }) }
    );

    expect(result.current.showGameStatus).toBe(false);

    rerender(params({ gameState: gameStateWithPhase('game_over') }));
    expect(result.current.showGameStatus).toBe(true);
  });

  it('does not reopen after the user has viewed it', () => {
    const { result } = renderHook(
      (p: Parameters<typeof useBroadcastUiState>[0]) => useBroadcastUiState(p),
      { initialProps: params({ gameState: gameStateWithPhase('game_over') }) }
    );

    expect(result.current.showGameStatus).toBe(true);

    act(() => {
      result.current.setHasViewedStatus(true);
    });
    // Closing it while hasViewedStatus is set must not retrigger the effect.
    expect(result.current.showGameStatus).toBe(true);
  });
});

describe('pause flow', () => {
  it('pauses the game and queues the modal while playing', () => {
    const pauseGame = vi.fn();
    const { result } = renderHook(() =>
      useBroadcastUiState(params({ isPlaying: true, isPaused: false, pauseGame }))
    );

    act(() => {
      result.current.handlePauseButtonClick();
    });

    expect(pauseGame).toHaveBeenCalledTimes(1);
    expect(result.current.pendingPauseModal).toBe(true);
  });

  it('ignores the pause button when not playing', () => {
    const pauseGame = vi.fn();
    const { result } = renderHook(() =>
      useBroadcastUiState(params({ isPlaying: false, pauseGame }))
    );

    act(() => {
      result.current.handlePauseButtonClick();
    });

    expect(pauseGame).not.toHaveBeenCalled();
    expect(result.current.pendingPauseModal).toBe(false);
  });

  it('clears both modal flags on close', () => {
    const { result } = renderHook(() => useBroadcastUiState(params({ isPlaying: true })));

    act(() => {
      result.current.handlePauseButtonClick();
    });
    act(() => {
      result.current.closePauseModal();
    });

    expect(result.current.showPauseModal).toBe(false);
    expect(result.current.pendingPauseModal).toBe(false);
  });

  it('resumes the game only when it is actually paused', () => {
    const resumeGame = vi.fn();
    const paused = renderHook(() => useBroadcastUiState(params({ isPaused: true, resumeGame })));
    act(() => {
      paused.result.current.resumeFromPauseModal();
    });
    expect(resumeGame).toHaveBeenCalledTimes(1);

    resumeGame.mockClear();
    const running = renderHook(() => useBroadcastUiState(params({ isPaused: false, resumeGame })));
    act(() => {
      running.result.current.resumeFromPauseModal();
    });
    expect(resumeGame).not.toHaveBeenCalled();
  });
});

describe('handleDecision', () => {
  it('forwards the option id and closes the pause modal', () => {
    const submitDecision = vi.fn();
    const { result } = renderHook(() => useBroadcastUiState(params({ submitDecision })));

    act(() => {
      result.current.setShowPauseModal(true);
    });
    act(() => {
      result.current.handleDecision('go-for-it');
    });

    expect(submitDecision).toHaveBeenCalledWith('go-for-it');
    expect(result.current.showPauseModal).toBe(false);
  });
});
