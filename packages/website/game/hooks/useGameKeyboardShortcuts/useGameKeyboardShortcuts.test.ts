/**
 * useGameKeyboardShortcuts Tests
 */

import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { useGameKeyboardShortcuts } from './useGameKeyboardShortcuts';

import type { TacticalPrompt } from '@game/lib/gamePlay/types';

function press(key: string) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  });
}

describe('useGameKeyboardShortcuts', () => {
  const callbacks = {
    setShowPauseModal: vi.fn(),
    setPendingPauseModal: vi.fn(),
    openPauseMenu: vi.fn(),
    startGame: vi.fn(),
    pauseGame: vi.fn(),
    resumeGame: vi.fn(),
    submitDecision: vi.fn(),
    toggleFullscreen: vi.fn(),
  };

  const baseParams = {
    isPlaying: false,
    isPaused: false,
    isLoading: false,
    isAwaitingDecision: false,
    tacticalPrompt: null as TacticalPrompt | null,
    aiDecisionMaker: false,
    showPauseModal: false,
    pendingPauseModal: false,
    guideOpen: false,
    ...callbacks,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Space', () => {
    it('starts the game when not playing', () => {
      renderHook(() => useGameKeyboardShortcuts(baseParams));
      press(' ');
      expect(callbacks.startGame).toHaveBeenCalledTimes(1);
    });

    it('resumes when paused', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({ ...baseParams, isPlaying: true, isPaused: true })
      );
      press(' ');
      expect(callbacks.resumeGame).toHaveBeenCalledTimes(1);
    });

    it('pauses when playing and not paused', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({ ...baseParams, isPlaying: true, isPaused: false })
      );
      press(' ');
      expect(callbacks.pauseGame).toHaveBeenCalledTimes(1);
    });
  });

  // The broadcast has no stepping back or forth: the game only moves on with PLAY
  it('N does nothing, paused or not', () => {
    renderHook(() => useGameKeyboardShortcuts({ ...baseParams, isPlaying: true, isPaused: true }));
    press('n');

    for (const callback of Object.values(callbacks)) expect(callback).not.toHaveBeenCalled();
  });

  it('F toggles fullscreen', () => {
    renderHook(() => useGameKeyboardShortcuts(baseParams));
    press('f');
    expect(callbacks.toggleFullscreen).toHaveBeenCalledTimes(1);
  });

  describe('Escape', () => {
    it('closes the modal and resumes when the modal is open and paused', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({
          ...baseParams,
          isPlaying: true,
          isPaused: true,
          showPauseModal: true,
        })
      );
      press('Escape');
      expect(callbacks.setShowPauseModal).toHaveBeenCalledWith(false);
      expect(callbacks.resumeGame).toHaveBeenCalledTimes(1);
    });

    it('requests the modal when paused with the modal closed', () => {
      renderHook(() => useGameKeyboardShortcuts({ ...baseParams, isPaused: true }));
      press('Escape');
      expect(callbacks.openPauseMenu).toHaveBeenCalledWith('esc');
    });

    it('opens the menu with the esc trigger while playing', () => {
      renderHook(() => useGameKeyboardShortcuts({ ...baseParams, isPlaying: true }));
      press('Escape');
      expect(callbacks.openPauseMenu).toHaveBeenCalledTimes(1);
      expect(callbacks.openPauseMenu).toHaveBeenCalledWith('esc');
    });
  });

  describe('tactical prompt quick-select', () => {
    const tacticalPrompt = {
      options: [{ id: 'go_for_it' }, { id: 'punt' }, { id: 'field_goal' }],
    } as unknown as TacticalPrompt;

    it('submits the matching option by number key', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({ ...baseParams, isAwaitingDecision: true, tacticalPrompt })
      );
      press('2');
      expect(callbacks.submitDecision).toHaveBeenCalledWith('punt');
    });

    it('ignores number keys outside the option range', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({ ...baseParams, isAwaitingDecision: true, tacticalPrompt })
      );
      press('9');
      expect(callbacks.submitDecision).not.toHaveBeenCalled();
    });
  });

  it('ignores non-ESC keys while the modal is open and no decision is pending', () => {
    renderHook(() => useGameKeyboardShortcuts({ ...baseParams, showPauseModal: true }));
    press(' ');
    press('n');
    press('f');
    expect(callbacks.startGame).not.toHaveBeenCalled();
    expect(callbacks.toggleFullscreen).not.toHaveBeenCalled();
  });

  it('leaves every key to the guided first game while it is open', () => {
    const tacticalPrompt = {
      options: [{ id: 'go_for_it' }, { id: 'punt' }, { id: 'field_goal' }],
    } as unknown as TacticalPrompt;
    renderHook(() =>
      useGameKeyboardShortcuts({
        ...baseParams,
        isPlaying: true,
        isPaused: true,
        isAwaitingDecision: true,
        tacticalPrompt,
        aiDecisionMaker: true,
        guideOpen: true,
      })
    );
    const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    act(() => {
      window.dispatchEvent(space);
    });
    press('f');
    press('1');
    press('Escape');

    expect(space.defaultPrevented).toBe(false);
    for (const callback of Object.values(callbacks)) expect(callback).not.toHaveBeenCalled();
  });

  it('removes its keydown listener on unmount', () => {
    const { unmount } = renderHook(() => useGameKeyboardShortcuts(baseParams));
    unmount();
    press('f');
    expect(callbacks.toggleFullscreen).not.toHaveBeenCalled();
  });

  describe('pause-modal orchestration effects', () => {
    it('opens the modal once the in-flight play settles', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({
          ...baseParams,
          pendingPauseModal: true,
          isPaused: true,
          isLoading: false,
        })
      );
      expect(callbacks.setShowPauseModal).toHaveBeenCalledWith(true);
      expect(callbacks.setPendingPauseModal).toHaveBeenCalledWith(false);
    });

    it('waits while a play is still loading', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({
          ...baseParams,
          pendingPauseModal: true,
          isPaused: true,
          isLoading: true,
        })
      );
      expect(callbacks.setShowPauseModal).not.toHaveBeenCalledWith(true);
    });

    it('requests the modal when a tactical decision arrives', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({ ...baseParams, isAwaitingDecision: true, isPlaying: true })
      );
      expect(callbacks.openPauseMenu).toHaveBeenCalledTimes(1);
      expect(callbacks.openPauseMenu).toHaveBeenCalledWith('fourth_down');
    });

    it('stays out of the way when the AI decision maker is on', () => {
      renderHook(() =>
        useGameKeyboardShortcuts({
          ...baseParams,
          isAwaitingDecision: true,
          isPlaying: true,
          aiDecisionMaker: true,
        })
      );
      expect(callbacks.openPauseMenu).not.toHaveBeenCalled();
    });
  });
});
