/**
 * Behavioral tests for the extracted AI-decision-maker orchestration.
 *
 * REQ-009 (04-04 Task 2): both `toggleAiDecisionMaker` and the auto-decide
 * effect resolve a pending tactical prompt by deriving the same seven
 * arguments from `gameState`/`tacticalPrompt` and handing them to the real
 * (unmocked) `makeAiTacticalDecision` — exactly as the monolith did inline.
 * These tests exercise the extracted functions against the real decision
 * logic so a wiring regression (wrong field read, dropped derivation) would
 * change the resolved option and fail here.
 *
 * The two orchestration paths intentionally differ in error handling:
 * `resolveAiDecisionOnToggle` (toggle / `submitDecision('auto')`) has no
 * try/catch, while `autoDecideTacticalPrompt` (the effect) falls back to the
 * prompt's first option on failure. Both are pinned below.
 */

import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { autoDecideTacticalPrompt, resolveAiDecisionOnToggle } from './aiDecisionMaker';
import { initialState, type GameEngineState } from './engineState';
import type { TacticalPrompt } from './types';

const FOURTH_DOWN_OPTIONS: TacticalPrompt['options'] = [
  { id: 'punt', label: 'Punt' },
  { id: 'field_goal', label: 'Field Goal' },
  { id: 'go_for_it', label: 'Go For It' },
];

function makeGameState(overrides: Partial<SimulationGameState> = {}): SimulationGameState {
  return {
    gameId: 'game-1',
    homeTeamId: 'home-1',
    awayTeamId: 'away-1',
    receivingTeamId: 'home-1',
    phase: 'normal_play',
    score: { home: 0, away: 0, homeByQuarter: [0, 0, 0, 0, 0], awayByQuarter: [0, 0, 0, 0, 0] },
    possession: {
      teamId: 'home-1',
      isHome: true,
      driveNumber: 1,
      drivePlays: 0,
      driveYards: 0,
      driveStartTime: 900,
      driveStartYardLine: 25,
    },
    downAndDistance: { down: 4, distance: 2, lineOfScrimmage: 70, firstDownMarker: 72 },
    clock: { quarter: 1, timeRemaining: 900, playClockRemaining: 40, isRunning: true },
    homeTimeouts: 3,
    awayTimeouts: 3,
    homeChallenges: 2,
    awayChallenges: 2,
    isKickoff: false,
    ...overrides,
  } as SimulationGameState;
}

function makeState(overrides: Partial<GameEngineState> = {}): GameEngineState {
  return {
    ...initialState,
    gameId: 'game-1',
    gameState: makeGameState(),
    tacticalPrompt: { type: 'fourth_down', message: '4th & 2', options: FOURTH_DOWN_OPTIONS },
    isAwaitingDecision: true,
    isPaused: true,
    ...overrides,
  };
}

describe('resolveAiDecisionOnToggle (toggle / submitDecision("auto") path)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns null when there is no pending decision to resolve', () => {
    const state = makeState({ tacticalPrompt: null, isAwaitingDecision: false });

    expect(resolveAiDecisionOnToggle(state)).toBeNull();
  });

  it('kicks a field goal when in range and not desperate', () => {
    // Home possession, line of scrimmage 70 -> 30 yards to the endzone (in FG range).
    const state = makeState({
      gameState: makeGameState({
        downAndDistance: { down: 4, distance: 2, lineOfScrimmage: 70, firstDownMarker: 72 },
      }),
    });

    expect(resolveAiDecisionOnToggle(state)).toBe('field_goal');
  });

  it('goes for it on 4th & short in range, behind, late in the 4th quarter', () => {
    const state = makeState({
      gameState: makeGameState({
        downAndDistance: { down: 4, distance: 2, lineOfScrimmage: 70, firstDownMarker: 72 },
        clock: { quarter: 4, timeRemaining: 120, playClockRemaining: 40, isRunning: true },
        score: {
          home: 10,
          away: 17,
          homeByQuarter: [0, 0, 0, 10, 0],
          awayByQuarter: [0, 0, 0, 17, 0],
        },
      }),
    });

    expect(resolveAiDecisionOnToggle(state)).toBe('go_for_it');
  });

  it('punts on 4th & long outside field goal range', () => {
    const state = makeState({
      gameState: makeGameState({
        downAndDistance: { down: 4, distance: 8, lineOfScrimmage: 30, firstDownMarker: 38 },
      }),
    });

    expect(resolveAiDecisionOnToggle(state)).toBe('punt');
  });

  it('propagates a thrown error instead of swallowing it (no try/catch, unlike the effect path)', () => {
    // `gameState.score.home` is read without optional chaining in the shared
    // helper; an undefined `score` triggers a real TypeError.
    const state = makeState({
      gameState: makeGameState({ score: undefined as unknown as SimulationGameState['score'] }),
    });

    expect(() => resolveAiDecisionOnToggle(state)).toThrow();
  });
});

describe('autoDecideTacticalPrompt (auto-decide effect path)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves the same option as the toggle path for an identical state', () => {
    const state = makeState({
      gameState: makeGameState({
        downAndDistance: { down: 4, distance: 8, lineOfScrimmage: 30, firstDownMarker: 38 },
      }),
    });

    expect(autoDecideTacticalPrompt(state)).toBe(resolveAiDecisionOnToggle(state));
    expect(autoDecideTacticalPrompt(state)).toBe('punt');
  });

  it("falls back to the prompt's first option when resolution throws", () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const state = makeState({
      gameState: makeGameState({ score: undefined as unknown as SimulationGameState['score'] }),
      tacticalPrompt: { type: 'fourth_down', message: '4th & 2', options: FOURTH_DOWN_OPTIONS },
    });

    const chosen = autoDecideTacticalPrompt(state);

    expect(chosen).toBe(FOURTH_DOWN_OPTIONS[0]?.id);
    expect(consoleError).toHaveBeenCalled();
  });

  it('returns an empty string when there is no pending decision (never null)', () => {
    const state = makeState({ tacticalPrompt: null, isAwaitingDecision: false });

    expect(autoDecideTacticalPrompt(state)).toBe('');
  });
});
