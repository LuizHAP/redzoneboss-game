/**
 * Deterministic play-delta tests for the extracted `executePlayAsync`.
 *
 * These are CHARACTERIZATION tests for the Phase 04 context split: they pin
 * the exact state delta a single play produces so that moving the loop out of
 * the monolithic `GamePlayProvider` (and, later, deleting the monolith in Plan
 * 04-07) cannot silently change play resolution.
 *
 * Determinism comes from two seams:
 *  - `executeBackendPlay` is injected, so the backend response is fixed.
 *  - `Math.random` is stubbed, so play-type selection is fixed.
 */

import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import type {
  SimulationGameState,
  SimulationEvent,
  PlayOutcome,
  TeamSimulationStats,
} from '@endzone/shared/types/simulation';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { buildInitialTeamStats } from './engineActions';
import type { EnginePlayContext } from './enginePlayContext';
import { initialState, type GameEngineState } from './engineState';
import { executePlayAsync } from './executePlayAsync';
import type { LiveStatusGame } from './mergeLiveStatus';
import type { FieldHighlight, TeamInfo } from './types';

import { readLiveState, served } from '@game/__tests__/mocks/gameActions';
import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

vi.mock(
  '@game/server/actions/games/readLiveState',
  () => import('@game/__tests__/mocks/gameActions')
);

const HOME: TeamInfo = {
  id: 'home-1',
  name: 'Buccaneers',
  city: 'Tampa Bay',
  abbreviation: 'TB',
  primaryColor: '#D50A0A',
  secondaryColor: '#34302B',
};

const AWAY: TeamInfo = {
  id: 'away-1',
  name: 'Falcons',
  city: 'Atlanta',
  abbreviation: 'ATL',
  primaryColor: '#A71930',
  secondaryColor: '#000000',
};

/** 1st & 10 at the home 25, Q1 15:00, 0-0, home has the ball. */
function makeGameState(overrides: Partial<SimulationGameState> = {}): SimulationGameState {
  return {
    gameId: 'game-1',
    homeTeamId: HOME.id,
    awayTeamId: AWAY.id,
    receivingTeamId: HOME.id,
    phase: 'normal_play',
    score: { home: 0, away: 0, homeByQuarter: [0, 0, 0, 0, 0], awayByQuarter: [0, 0, 0, 0, 0] },
    possession: {
      teamId: HOME.id,
      isHome: true,
      driveNumber: 1,
      drivePlays: 0,
      driveYards: 0,
      driveStartTime: 900,
      driveStartYardLine: 25,
    },
    downAndDistance: { down: 1, distance: 10, lineOfScrimmage: 25, firstDownMarker: 35 },
    clock: { quarter: 1, timeRemaining: 900, playClockRemaining: 40, isRunning: true },
    homeTimeouts: 3,
    awayTimeouts: 3,
    homeChallenges: 2,
    awayChallenges: 2,
    isKickoff: false,
    ...overrides,
  };
}

function makeEngineState(overrides: Partial<GameEngineState> = {}): GameEngineState {
  return {
    ...initialState,
    gameId: 'game-1',
    gameState: makeGameState(),
    homeTeam: HOME,
    awayTeam: AWAY,
    userTeamId: HOME.id,
    homeTeamStats: buildInitialTeamStats(HOME.id, 'game-1'),
    awayTeamStats: buildInitialTeamStats(AWAY.id, 'game-1'),
    currentWeek: 1,
    isPlaying: true,
    ceremonyPhase: 'none',
    ...overrides,
  };
}

/**
 * The hook's own timing: `setState` reaches `stateRef` only when React renders.
 */
function makeDeferredHarness(state: GameEngineState) {
  let reactState = state;
  const queued: ((prev: GameEngineState) => GameEngineState)[] = [];
  const stateRef = { current: state };
  const ctx: EnginePlayContext = {
    setState: (updater) => {
      queued.push(
        typeof updater === 'function'
          ? (updater as (p: GameEngineState) => GameEngineState)
          : () => updater
      );
    },
    stateRef,
    playIntervalRef: { current: null },
    playCountRef: { current: 0 },
    snapRef: { current: null },
  };
  const render = () => {
    reactState = queued.splice(0).reduce((prev, update) => update(prev), reactState);
    stateRef.current = reactState;
  };
  return { ctx, stateRef, render };
}

/**
 * Minimal engine harness: applies `setState` updaters to a live object and
 * keeps `stateRef` in sync, exactly as the hook does.
 */
function makeHarness(state: GameEngineState) {
  const stateRef = { current: state };
  const ctx: EnginePlayContext = {
    setState: (updater) => {
      stateRef.current =
        typeof updater === 'function'
          ? (updater as (p: GameEngineState) => GameEngineState)(stateRef.current)
          : updater;
    },
    stateRef,
    playIntervalRef: { current: null },
    playCountRef: { current: 0 },
    snapRef: { current: null },
  };
  return { ctx, stateRef };
}

/** A fixed 12-yard completion that moves home from the 25 to the 37. */
function makeBackendResult(): {
  kind: 'played';
  event: SimulationEvent;
  outcome: PlayOutcome;
  newState: SimulationGameState;
  followUpEvents: SimulationEvent[];
  highlights: FieldHighlight[];
  week: LiveStatusGame[];
  nextSnap: number | null;
  aggressiveness: GameLevelsView | null;
} {
  const outcome: PlayOutcome = {
    playType: 'pass',
    result: 'complete',
    yardsGained: 12,
    isFirstDown: true,
    isTurnover: false,
    isScoring: false,
    description: 'complete for 12 yards',
    timeElapsed: 0,
    offenseTeamId: HOME.id,
  };
  const event: SimulationEvent = {
    timestamp: 1,
    gameId: 'game-1',
    quarter: 1,
    time: 'Q1 14:40 TB',
    eventType: 'play',
    description: 'complete for 12 yards',
    details: {
      playType: 'pass',
      result: 'complete',
      yardsGained: 12,
      points: 0,
      isScoring: false,
      down: 1,
      distance: 10,
      yardLine: 25,
      offenseTeamId: HOME.id,
      outcome,
    },
  };
  const newState = makeGameState({
    downAndDistance: { down: 1, distance: 10, lineOfScrimmage: 37, firstDownMarker: 47 },
    clock: { quarter: 1, timeRemaining: 880, playClockRemaining: 40, isRunning: true },
  });
  return {
    kind: 'played',
    event,
    outcome,
    newState,
    followUpEvents: [],
    highlights: [],
    week: [],
    nextSnap: null,
    aggressiveness: null,
  };
}

describe('executePlayAsync', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('applies the exact state delta for a completed pass', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    const backend = vi.fn().mockResolvedValue(makeBackendResult());

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    const next = stateRef.current;

    // Clock / down / distance / possession advanced to the backend's new state
    expect(next.gameState?.clock.timeRemaining).toBe(880);
    expect(next.gameState?.clock.quarter).toBe(1);
    expect(next.gameState?.downAndDistance?.down).toBe(1);
    expect(next.gameState?.downAndDistance?.distance).toBe(10);
    expect(next.gameState?.downAndDistance?.lineOfScrimmage).toBe(37);
    expect(next.gameState?.possession?.teamId).toBe(HOME.id);

    // Score unchanged on a non-scoring play
    expect(next.gameState?.score.home).toBe(0);
    expect(next.gameState?.score.away).toBe(0);

    // Play appended exactly once, and surfaced as the last outcome
    expect(next.plays).toHaveLength(1);
    expect(next.plays[0]?.description).toBe('complete for 12 yards');
    expect(next.lastPlayOutcome?.yardsGained).toBe(12);

    // Offense stats accumulated on the home team only
    const home = next.homeTeamStats as TeamSimulationStats;
    const away = next.awayTeamStats as TeamSimulationStats;
    expect(home.totalPlays).toBe(1);
    expect(home.totalYards).toBe(12);
    expect(home.passingAttempts).toBe(1);
    expect(home.passingCompletions).toBe(1);
    expect(home.passingYards).toBe(12);
    expect(home.firstDowns).toBe(1);
    expect(away.totalPlays).toBe(0);

    // No 4th-down prompt on a fresh 1st & 10
    expect(next.isAwaitingDecision).toBe(false);
    expect(next.tacticalPrompt).toBeNull();
    expect(next.isPaused).toBe(false);

    // The play counter advanced
    expect(ctx.playCountRef.current).toBe(1);

    // The play is left to the server's play caller
    expect(backend).toHaveBeenCalledTimes(1);
    expect(backend.mock.calls[0]?.[1]).toBe('auto');
  });

  // Every snap was a coin flip between a run and a pass, 3rd-and-15 included, and the
  // opponent punted every 4th down outside field goal range.
  it("leaves the opponent's 4th down to the server's play caller", async () => {
    const state = makeEngineState({
      gameState: makeGameState({
        possession: {
          teamId: AWAY.id,
          isHome: false,
          driveNumber: 2,
          drivePlays: 3,
          driveYards: 20,
          driveStartTime: 900,
          driveStartYardLine: 25,
        },
        // 4th & 1 near midfield: NFL coaches usually go for it
        downAndDistance: { down: 4, distance: 1, lineOfScrimmage: 48, firstDownMarker: 49 },
      }),
    });
    const { ctx } = makeHarness(state);
    const backend = vi.fn().mockResolvedValue(makeBackendResult());

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(backend.mock.calls[0]?.[1]).toBe('auto');
    expect(backend.mock.calls[0]?.[2]).toBeUndefined();
  });

  // "Let AI decide for me" called the user's 4th downs with a rule of its own in the browser:
  // at 0-0 it kicked on 4th and goal from the 2, where NFL teams went for it 79% of the time in
  // 2023-25. The server calls them now, as it calls the opponent's.
  describe('when the AI decides for the user', () => {
    const userFourthAndTwo = {
      down: 4 as const,
      distance: 2,
      lineOfScrimmage: 98,
      firstDownMarker: 100,
    };

    it("leaves the user's 4th down to the server's play caller", async () => {
      const state = makeEngineState({
        aiDecisionMaker: true,
        gameState: makeGameState({ downAndDistance: userFourthAndTwo }),
      });
      const { ctx, stateRef } = makeHarness(state);
      const backend = vi.fn().mockResolvedValue(makeBackendResult());

      await executePlayAsync({ ...ctx, executeBackendPlay: backend });

      expect(backend.mock.calls[0]?.[1]).toBe('auto');
      expect(backend.mock.calls[0]?.[2]).toBeUndefined();
      expect(stateRef.current.tacticalPrompt).toBeNull();
    });

    it('decides nothing ahead when a play leaves the user on 4th down', async () => {
      const result = makeBackendResult();
      result.newState = makeGameState({ downAndDistance: userFourthAndTwo });
      const { ctx, stateRef } = makeHarness(makeEngineState({ aiDecisionMaker: true }));

      await executePlayAsync({ ...ctx, executeBackendPlay: vi.fn().mockResolvedValue(result) });

      expect(stateRef.current.pendingTacticalDecision).toBeUndefined();
      expect(stateRef.current.isAwaitingDecision).toBe(false);
      expect(stateRef.current.tacticalPrompt).toBeNull();
    });
  });

  describe("the user's 4th down at their own 40, 4th and 8", () => {
    const ownForty = {
      down: 4 as const,
      distance: 8,
      lineOfScrimmage: 40,
      firstDownMarker: 48,
    };
    const levels = (level: 'conservative' | 'aggressive') => ({
      home: { level, fixed: false },
      away: { level: 'balanced' as const, fixed: false },
    });

    it('punts on its own when the server level is conservative', async () => {
      const state = makeEngineState({
        gameState: makeGameState({ downAndDistance: ownForty }),
        aggressiveness: levels('conservative'),
      });
      const { ctx, stateRef } = makeHarness(state);
      const backend = vi.fn().mockResolvedValue(makeBackendResult());

      await executePlayAsync({ ...ctx, executeBackendPlay: backend });

      expect(backend.mock.calls[0]?.[2]).toBe('punt');
      expect(stateRef.current.tacticalPrompt).toBeNull();
    });

    it('asks the user when the server level is aggressive', async () => {
      const state = makeEngineState({
        gameState: makeGameState({ downAndDistance: ownForty }),
        aggressiveness: levels('aggressive'),
      });
      const { ctx, stateRef } = makeHarness(state);
      const backend = vi.fn();

      await executePlayAsync({ ...ctx, executeBackendPlay: backend });

      expect(backend).not.toHaveBeenCalled();
      expect(stateRef.current.tacticalPrompt?.type).toBe('fourth_down');
    });

    it('sends auto when the AI decides, whatever the level', async () => {
      const state = makeEngineState({
        aiDecisionMaker: true,
        gameState: makeGameState({ downAndDistance: ownForty }),
        aggressiveness: levels('aggressive'),
      });
      const { ctx } = makeHarness(state);
      const backend = vi.fn().mockResolvedValue(makeBackendResult());

      await executePlayAsync({ ...ctx, executeBackendPlay: backend });

      expect(backend.mock.calls[0]?.[1]).toBe('auto');
      expect(backend.mock.calls[0]?.[2]).toBeUndefined();
    });

    it("reads the next-snap prompt check from the played snap's new level", async () => {
      const result = makeBackendResult();
      result.newState = makeGameState({ downAndDistance: ownForty });
      result.aggressiveness = levels('aggressive');
      const { ctx, stateRef } = makeHarness(makeEngineState());

      await executePlayAsync({ ...ctx, executeBackendPlay: vi.fn().mockResolvedValue(result) });

      expect(stateRef.current.aggressiveness).toEqual(levels('aggressive'));
      expect(stateRef.current.tacticalPrompt?.type).toBe('fourth_down');
      expect(stateRef.current.isAwaitingDecision).toBe(true);
    });

    it("keeps today's auto-punt when the state has no levels", async () => {
      const state = makeEngineState({
        gameState: makeGameState({ downAndDistance: ownForty }),
      });
      const { ctx, stateRef } = makeHarness(state);
      const backend = vi.fn().mockResolvedValue(makeBackendResult());

      await executePlayAsync({ ...ctx, executeBackendPlay: backend });

      expect(stateRef.current.aggressiveness).toBeNull();
      expect(backend.mock.calls[0]?.[2]).toBe('punt');
    });
  });

  it("sends the user's decision to go for it on 4th down with a server-called play", async () => {
    const state = makeEngineState({
      gameState: makeGameState({
        downAndDistance: { down: 4, distance: 2, lineOfScrimmage: 65, firstDownMarker: 67 },
      }),
      pendingTacticalDecision: 'go_for_it',
    });
    const { ctx } = makeHarness(state);
    const backend = vi.fn().mockResolvedValue(makeBackendResult());

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(backend.mock.calls[0]?.[1]).toBe('auto');
    expect(backend.mock.calls[0]?.[2]).toBe('go_for_it');
  });

  it('counts screens, play action, draws and sneaks in the live box score', async () => {
    for (const [playType, field] of [
      ['screen', 'passingAttempts'],
      ['play_action', 'passingAttempts'],
      ['draw', 'rushingAttempts'],
      ['qb_sneak', 'rushingAttempts'],
    ] as const) {
      const { home } = await boxScoresAfter(scoringResult(playType, 'complete', 0));
      expect(home[field], playType).toBe(1);
    }
  });

  it('credits a possession to the team gaining the ball on a turnover', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    const result = makeBackendResult();
    result.newState.possession = {
      teamId: AWAY.id,
      isHome: false,
      driveNumber: 2,
      drivePlays: 0,
      driveYards: 0,
      driveStartTime: 880,
      driveStartYardLine: 25,
    };
    const backend = vi.fn().mockResolvedValue(result);

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(stateRef.current.awayTeamStats?.possessions).toBe(1);
    expect(stateRef.current.homeTeamStats?.possessions).toBe(0);
  });

  // The backend response carries the result and the points, never a scoringType.
  function scoringResult(playType: string, result: string, points: number) {
    const backendResult = makeBackendResult();
    Object.assign(backendResult.outcome, { playType, result, isScoring: points > 0 });
    Object.assign(backendResult.event.details, { playType, result, points, isScoring: points > 0 });
    return backendResult;
  }

  async function boxScoresAfter(backendResult: ReturnType<typeof makeBackendResult>) {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    await executePlayAsync({
      ...ctx,
      executeBackendPlay: vi.fn().mockResolvedValue(backendResult),
    });
    return {
      home: stateRef.current.homeTeamStats as TeamSimulationStats,
      away: stateRef.current.awayTeamStats as TeamSimulationStats,
    };
  }

  it('counts a touchdown pass in the offense box score', async () => {
    const { home } = await boxScoresAfter(scoringResult('pass', 'touchdown', 6));

    expect(home).toMatchObject({ passingTouchdowns: 1, receivingTouchdowns: 1 });
  });

  it('counts field goal attempts and makes', async () => {
    const made = await boxScoresAfter(scoringResult('field_goal', 'field_goal', 3));
    const missed = await boxScoresAfter(scoringResult('field_goal', 'missed', 0));

    expect(made.home).toMatchObject({ fieldGoalAttempts: 1, fieldGoalsMade: 1 });
    expect(missed.home).toMatchObject({ fieldGoalAttempts: 1, fieldGoalsMade: 0 });
  });

  // GB x IND's summary read 1/1 - 1/1 for a game whose plays had 0/1 and 2/2: two snaps had left
  // the same state (RED-63). One snap at a time, each kick counts for the team that kicked it.
  it('counts a missed field goal and two made ones in one game for the teams that kicked them', async () => {
    const awayBall = makeGameState({
      possession: { ...makeGameState().possession!, teamId: AWAY.id, isHome: false },
    });
    const kick = (result: string, points: number) => ({
      ...scoringResult('field_goal', result, points),
      newState: awayBall,
    });
    const { ctx, stateRef } = makeHarness(makeEngineState());

    for (const backendResult of [kick('missed', 0), kick('field_goal', 3), kick('field_goal', 3)]) {
      await executePlayAsync({
        ...ctx,
        executeBackendPlay: vi.fn().mockResolvedValue(backendResult),
      });
    }

    expect(stateRef.current.homeTeamStats).toMatchObject({
      fieldGoalAttempts: 1,
      fieldGoalsMade: 0,
    });
    expect(stateRef.current.awayTeamStats).toMatchObject({
      fieldGoalAttempts: 2,
      fieldGoalsMade: 2,
    });
  });

  // The final summary gave 55 total yards to a team with 229 passing and 46 rushing: each punt
  // took its net distance off the kicking team's total.
  it('counts rushing and passing net of sacks as total yards, and no punt', async () => {
    const punt = scoringResult('punt', 'punt', 0);
    punt.outcome.yardsGained = -43;
    expect((await boxScoresAfter(punt)).home).toMatchObject({ punts: 1, totalYards: 0 });

    const sack = scoringResult('pass', 'sack', 0);
    sack.outcome.yardsGained = -9;
    sack.event.details.isSack = true;
    expect((await boxScoresAfter(sack)).home.totalYards).toBe(-9);
  });

  // A sack counted as a pass attempt, a catch knocked loose as an incompletion, and no giveaway
  // ever reached the turnover column.
  it('counts sacks, lost fumbles and catches knocked loose as the box score does', async () => {
    const sack = scoringResult('pass', 'sack', 0);
    sack.event.details.isSack = true;
    expect((await boxScoresAfter(sack)).home).toMatchObject({
      sacksAllowed: 1,
      passingAttempts: 0,
    });

    const stripSack = scoringResult('pass', 'fumble', 0);
    stripSack.event.details.isSack = true;
    expect((await boxScoresAfter(stripSack)).home).toMatchObject({
      sacksAllowed: 1,
      passingAttempts: 0,
      turnovers: 1,
    });

    const catchFumble = await boxScoresAfter(scoringResult('pass', 'fumble', 0));
    expect(catchFumble.home).toMatchObject({
      passingAttempts: 1,
      passingCompletions: 1,
      turnovers: 1,
    });
  });

  // The try after a touchdown and the kickoff that followed never reached the play log.
  it('logs the plays the server ran after the play and keeps its highlights for the field', async () => {
    const result = scoringResult('pass', 'touchdown', 6);
    const extraPoint = { ...result.event, description: 'TB extra point is GOOD!' };
    const highlight: FieldHighlight = {
      kind: 'touchdown',
      label: 'TOUCHDOWN',
      quarter: 1,
      offenseIsHome: true,
      teamIsHome: true,
    };
    const { ctx, stateRef } = makeHarness(makeEngineState());
    await executePlayAsync({
      ...ctx,
      executeBackendPlay: vi.fn().mockResolvedValue({
        ...result,
        followUpEvents: [extraPoint],
        highlights: [highlight],
      }),
    });

    expect(stateRef.current.plays.map((play) => play.description)).toEqual([
      result.event.description,
      'TB extra point is GOOD!',
    ]);
    expect(stateRef.current.fieldHighlights).toEqual([highlight]);
  });

  // The week's other games came from a poll every 5 seconds, apart from the plays that moved
  // them; each live play now sends the games it synced.
  it("updates the week's other games from the play's response", async () => {
    const other = {
      id: 'other-1',
      homeTeamId: 'h',
      awayTeamId: 'a',
      homeTeamName: 'Home',
      homeTeamAbbr: 'HOM',
      homeTeam: teamMarkForTest('HOM'),
      awayTeamName: 'Away',
      awayTeamAbbr: 'AWY',
      awayTeam: teamMarkForTest('AWY'),
      homeScore: 0,
      awayScore: 0,
      status: 'in_progress' as const,
    };
    const { ctx, stateRef } = makeHarness(makeEngineState({ backgroundGames: [other] }));
    await executePlayAsync({
      ...ctx,
      executeBackendPlay: vi.fn().mockResolvedValue({
        ...makeBackendResult(),
        week: [
          {
            id: 'other-1',
            homeScore: 7,
            awayScore: 3,
            status: 'in_progress',
            quarter: 2,
            timeRemaining: '8:15',
          },
        ],
      }),
    });

    expect(stateRef.current.backgroundGames[0]).toMatchObject({
      homeScore: 7,
      awayScore: 3,
      quarter: 2,
      timeRemaining: 495,
    });
  });

  // When the server could not run a play, the front made one up and went on with the game.
  it('pauses with the reason instead of making a play up when the server fails', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    await executePlayAsync({
      ...ctx,
      executeBackendPlay: vi
        .fn()
        .mockResolvedValue({ kind: 'failed', message: 'Database is locked' }),
    });

    expect(stateRef.current.plays).toHaveLength(0);
    expect(stateRef.current.gameState?.downAndDistance?.lineOfScrimmage).toBe(25);
    expect(stateRef.current).toMatchObject({ isPaused: true, playError: 'Database is locked' });
  });

  it('ends the game when the server says it is already over', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    await executePlayAsync({
      ...ctx,
      executeBackendPlay: vi.fn().mockResolvedValue({ kind: 'game_over' }),
    });

    expect(stateRef.current.plays).toHaveLength(0);
    expect(stateRef.current.gameState?.phase).toBe('game_over');
  });

  it('credits a takeaway or punt returned for a touchdown to the other team', async () => {
    for (const [playType, result] of [
      ['pass', 'interception'],
      ['punt', 'return_touchdown'],
    ] as const) {
      const { home, away } = await boxScoresAfter(scoringResult(playType, result, 6));

      expect(away.returnTouchdowns, result).toBe(1);
      expect(home, result).toMatchObject({ passingTouchdowns: 0, returnTouchdowns: 0 });
    }
  });

  function penaltyResult(yardsGained: number) {
    const result = makeBackendResult();
    result.outcome.result = 'penalty';
    result.outcome.yardsGained = yardsGained;
    result.outcome.isFirstDown = false;
    result.event.details.result = 'penalty';
    result.event.details.yardsGained = yardsGained;
    return result;
  }

  // A penalty replaces the play: it is nobody's attempt or yardage.
  it('charges a defensive foul to the defense instead of the offense', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    const backend = vi.fn().mockResolvedValue(penaltyResult(15));

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(stateRef.current.homeTeamStats).toMatchObject({
      totalPlays: 0,
      passingAttempts: 0,
      passingYards: 0,
      penalties: 0,
    });
    expect(stateRef.current.awayTeamStats).toMatchObject({ penalties: 1, penaltyYards: 15 });
  });

  it('charges an offensive foul to the offense', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    const backend = vi.fn().mockResolvedValue(penaltyResult(-10));

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(stateRef.current.homeTeamStats).toMatchObject({
      totalPlays: 0,
      passingYards: 0,
      penalties: 1,
      penaltyYards: 10,
    });
  });

  it('pauses for a user 4th-down decision instead of calling the backend', async () => {
    const state = makeEngineState({
      gameState: makeGameState({
        // 4th & 2 at the opponent 45 -> user territory, short yardage: prompt
        downAndDistance: { down: 4, distance: 2, lineOfScrimmage: 65, firstDownMarker: 67 },
      }),
    });
    const { ctx, stateRef } = makeHarness(state);
    const backend = vi.fn();

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(backend).not.toHaveBeenCalled();
    expect(stateRef.current.isPaused).toBe(true);
    expect(stateRef.current.isAwaitingDecision).toBe(true);
    expect(stateRef.current.tacticalPrompt?.type).toBe('fourth_down');
    expect(stateRef.current.plays).toHaveLength(0);
  });

  // The live line of scrimmage is the offense's own, but the away team's was read as the home
  // team's: away at its own 25 was 25 yards from a touchdown, so the user was offered a field
  // goal from deep in their own end.
  it("punts on its own from deep in its end when the user's team is the away team", async () => {
    const state = makeEngineState({
      userTeamId: AWAY.id,
      gameState: makeGameState({
        possession: { ...makeGameState().possession!, teamId: AWAY.id, isHome: false },
        downAndDistance: { down: 4, distance: 8, lineOfScrimmage: 25, firstDownMarker: 33 },
      }),
    });
    const { ctx, stateRef } = makeHarness(state);
    const backend = vi.fn().mockResolvedValue(makeBackendResult());

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(stateRef.current.tacticalPrompt).toBeNull();
    expect(backend.mock.calls[0]?.[2]).toBe('punt');
  });

  it('consumes a pending tactical decision and forwards it to the backend', async () => {
    const state = makeEngineState({
      gameState: makeGameState({
        downAndDistance: { down: 4, distance: 2, lineOfScrimmage: 65, firstDownMarker: 67 },
      }),
      pendingTacticalDecision: 'field_goal',
    });
    const { ctx, stateRef } = makeHarness(state);
    const backend = vi.fn().mockResolvedValue(makeBackendResult());

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(backend).toHaveBeenCalledTimes(1);
    expect(backend.mock.calls[0]?.[1]).toBe('field_goal');
    expect(backend.mock.calls[0]?.[2]).toBe('field_goal');
    expect(stateRef.current.pendingTacticalDecision).toBeUndefined();
  });

  it('does not advance the game while paused or awaiting a decision', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState({ isPaused: true }));
    const backend = vi.fn();

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(backend).not.toHaveBeenCalled();
    expect(stateRef.current.plays).toHaveLength(0);
    expect(ctx.playCountRef.current).toBe(0);
  });

  // The server plays the week's other games out when the live game ends; the browser asked it to
  // do so again when an overtime game ended.
  it('stops a finished game without asking the server to finish the week again', async () => {
    const state = makeEngineState({ gameState: makeGameState({ phase: 'game_over' }) });
    const { ctx, stateRef } = makeHarness(state);

    await executePlayAsync({ ...ctx, executeBackendPlay: vi.fn() });

    expect(stateRef.current.isPlaying).toBe(false);
  });

  it('ends the game when the Q4 clock has expired', async () => {
    const state = makeEngineState({
      gameState: makeGameState({
        clock: { quarter: 4, timeRemaining: 0, playClockRemaining: 40, isRunning: true },
      }),
    });
    const { ctx, stateRef } = makeHarness(state);
    const backend = vi.fn();

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });

    expect(backend).not.toHaveBeenCalled();
    expect(stateRef.current.gameState?.phase).toBe('game_over');
    expect(stateRef.current.isPlaying).toBe(false);
  });

  // The user's Field Goal went out with two snaps started before React rendered, and the second
  // ran as the opponent's 1st and 10: an 87-yard field goal.
  it('sends a 4th down decision once when two snaps start before a render', async () => {
    const state = makeEngineState({
      gameState: makeGameState({
        downAndDistance: { down: 4, distance: 5, lineOfScrimmage: 70, firstDownMarker: 75 },
      }),
      pendingTacticalDecision: 'field_goal',
    });
    const { ctx } = makeDeferredHarness(state);
    const backend = vi.fn().mockResolvedValue(makeBackendResult());

    await Promise.all([
      executePlayAsync({ ...ctx, executeBackendPlay: backend }),
      executePlayAsync({ ...ctx, executeBackendPlay: backend }),
    ]);

    expect(backend.mock.calls.filter((call) => call[2] === 'field_goal')).toHaveLength(1);
  });

  it("drops a decision left over on the opponent's 1st and 10", async () => {
    const state = makeEngineState({
      gameState: makeGameState({
        possession: {
          teamId: AWAY.id,
          isHome: false,
          driveNumber: 2,
          drivePlays: 0,
          driveYards: 0,
          driveStartTime: 780,
          driveStartYardLine: 30,
        },
        downAndDistance: { down: 1, distance: 10, lineOfScrimmage: 30, firstDownMarker: 40 },
      }),
      pendingTacticalDecision: 'field_goal',
    });
    const { ctx, stateRef, render } = makeDeferredHarness(state);
    const backend = vi.fn().mockResolvedValue(makeBackendResult());

    await executePlayAsync({ ...ctx, executeBackendPlay: backend });
    render();

    expect(backend.mock.calls[0]?.slice(1, 3)).toEqual(['auto', undefined]);
    expect(stateRef.current.pendingTacticalDecision).toBeUndefined();
  });

  describe('the snap number', () => {
    const sentSnaps = (backend: ReturnType<typeof vi.fn>) =>
      backend.mock.calls.map((call) => call[6]);

    // An old number on a snap scheduled before the next render is answered as a retry of the
    // previous play, which then shows twice.
    it('sends the next number on a snap that starts before React renders', async () => {
      const { ctx } = makeDeferredHarness(makeEngineState());
      ctx.snapRef.current = 3;
      const backend = vi
        .fn()
        .mockResolvedValueOnce({ ...makeBackendResult(), nextSnap: 4 })
        .mockResolvedValueOnce({ ...makeBackendResult(), nextSnap: 5 });

      await executePlayAsync({ ...ctx, executeBackendPlay: backend });
      await executePlayAsync({ ...ctx, executeBackendPlay: backend });

      expect(sentSnaps(backend)).toEqual([3, 4]);
      expect(ctx.snapRef.current).toBe(5);
    });

    it('sends the same number again when Try again follows a failed play', async () => {
      const { ctx, stateRef } = makeHarness(makeEngineState());
      ctx.snapRef.current = 3;
      const backend = vi
        .fn()
        .mockResolvedValueOnce({ kind: 'failed', message: 'Database is locked' })
        .mockResolvedValueOnce({ ...makeBackendResult(), nextSnap: 4 });

      await executePlayAsync({ ...ctx, executeBackendPlay: backend });
      expect(ctx.snapRef.current).toBe(3);
      stateRef.current = { ...stateRef.current, isPaused: false, playError: null };
      await executePlayAsync({ ...ctx, executeBackendPlay: backend });

      expect(sentSnaps(backend)).toEqual([3, 3]);
      expect(ctx.snapRef.current).toBe(4);
    });

    describe('when another window moved the game on', () => {
      const stale = () => vi.fn().mockResolvedValue({ kind: 'stale', currentSnap: 9 });

      beforeEach(() => {
        readLiveState.mockReset();
      });

      it('reopens the game where the server has it, paused, from its next snap', async () => {
        readLiveState.mockResolvedValue(
          served({
            gameState: {
              homeScore: 7,
              awayScore: 0,
              quarter: 1,
              timeRemaining: '9:05',
              possession: 'away',
              isCompleted: false,
            },
            nextDown: { down: 2, distance: 7, yardLine: 33 },
            plays: [
              {
                quarter: 1,
                time: '9:40',
                down: 1,
                distance: 10,
                yardLine: 30,
                playType: 'run',
                result: 'rush',
                yardsGained: 3,
                description: 'Robinson runs for 3 yards',
                teamId: AWAY.id,
                isScoring: false,
              },
            ],
            week: [],
            nextSnap: 9,
          })
        );
        const { ctx, stateRef } = makeHarness(makeEngineState());
        ctx.snapRef.current = 3;

        await executePlayAsync({ ...ctx, executeBackendPlay: stale() });

        expect(readLiveState).toHaveBeenCalledWith({ gameId: 'game-1' });
        expect(stateRef.current).toMatchObject({ isPaused: true, playError: null });
        expect(stateRef.current.gameState).toMatchObject({
          score: { home: 7, away: 0 },
          possession: { teamId: AWAY.id },
          downAndDistance: { down: 2, distance: 7, lineOfScrimmage: 33 },
        });
        expect(stateRef.current.plays.map((play) => play.description)).toEqual([
          'Robinson runs for 3 yards',
        ]);
        expect(ctx.snapRef.current).toBe(9);
      });

      it("pauses with a reload message when the game can't be read", async () => {
        readLiveState.mockRejectedValue(new TypeError('Failed to fetch'));
        const { ctx, stateRef } = makeHarness(makeEngineState());
        ctx.snapRef.current = 3;

        await executePlayAsync({ ...ctx, executeBackendPlay: stale() });

        expect(stateRef.current).toMatchObject({
          isPaused: true,
          playError: 'This game moved on in another window. Reload the page to continue.',
        });
        expect(stateRef.current.plays).toHaveLength(0);
        expect(ctx.snapRef.current).toBe(3);
      });
    });
  });
});

// contracts/prefetch.md: the server's time hides behind the replay, and never ahead of the player.
describe('the next snap during the replay', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const played = (nextSnap: number, overrides: Partial<SimulationGameState> = {}) => ({
    ...makeBackendResult(),
    nextSnap,
    newState: { ...makeBackendResult().newState, ...overrides },
  });

  it('is asked for as soon as a play answers, then shown in its turn without a second request', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    const prefetchRef: EnginePlayContext['prefetchRef'] = { current: null };
    ctx.snapRef.current = 4;
    const backend = vi.fn().mockResolvedValueOnce(played(5)).mockResolvedValueOnce(played(6));

    await executePlayAsync({ ...ctx, prefetchRef, executeBackendPlay: backend });

    expect(backend).toHaveBeenCalledTimes(2);
    expect(backend.mock.calls[1]).toEqual([
      'game-1',
      'auto',
      undefined,
      HOME,
      AWAY,
      { teamId: HOME.id, isHome: true },
      5,
    ]);
    expect(stateRef.current.plays).toHaveLength(1);

    backend.mockResolvedValueOnce(played(7));
    await executePlayAsync({ ...ctx, prefetchRef, executeBackendPlay: backend });

    expect(backend).toHaveBeenCalledTimes(3);
    expect(backend.mock.calls[2]?.[6]).toBe(6);
    expect(stateRef.current.plays).toHaveLength(2);
    expect(ctx.snapRef.current).toBe(6);
  });

  it('waits for the player when the play leaves a 4th down', async () => {
    const { ctx } = makeHarness(makeEngineState());
    const prefetchRef: EnginePlayContext['prefetchRef'] = { current: null };
    const backend = vi.fn().mockResolvedValueOnce(
      played(5, {
        downAndDistance: { down: 4, distance: 2, lineOfScrimmage: 60, firstDownMarker: 62 },
      })
    );

    await executePlayAsync({ ...ctx, prefetchRef, executeBackendPlay: backend });

    expect(backend).toHaveBeenCalledTimes(1);
    expect(prefetchRef.current).toBeNull();
  });

  it('asks for nothing after the game ends', async () => {
    const { ctx } = makeHarness(makeEngineState());
    const prefetchRef: EnginePlayContext['prefetchRef'] = { current: null };
    const backend = vi.fn().mockResolvedValueOnce(played(5, { phase: 'game_over' }));

    await executePlayAsync({ ...ctx, prefetchRef, executeBackendPlay: backend });

    expect(backend).toHaveBeenCalledTimes(1);
    expect(prefetchRef.current).toBeNull();
  });

  it('shows a failed snap asked ahead as the retry, in its turn', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());
    const prefetchRef: EnginePlayContext['prefetchRef'] = { current: null };
    const backend = vi
      .fn()
      .mockResolvedValueOnce(played(5))
      .mockResolvedValueOnce({ kind: 'failed', message: 'The play could not be made' });

    await executePlayAsync({ ...ctx, prefetchRef, executeBackendPlay: backend });
    expect(stateRef.current.playError).toBeFalsy();

    await executePlayAsync({ ...ctx, prefetchRef, executeBackendPlay: backend });

    expect(backend).toHaveBeenCalledTimes(2);
    expect(stateRef.current).toMatchObject({
      isPaused: true,
      playError: 'The play could not be made',
    });
  });
});

describe('executePlayAsync at the end of the first quarter', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const endOfQuarterOne = (phase: SimulationGameState['phase']) => ({
    ...makeBackendResult(),
    newState: makeGameState({
      phase,
      clock: { quarter: 1, timeRemaining: 0, playClockRemaining: 40, isRunning: false },
    }),
  });

  // A demo ends at the first quarter's clock, with the server's answer already complete.
  it('leaves the clock at quarter 1, 0:00 on a game the server completed', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());

    await executePlayAsync({
      ...ctx,
      executeBackendPlay: vi.fn().mockResolvedValue(endOfQuarterOne('game_over')),
    });

    expect(stateRef.current.gameState?.clock).toMatchObject({ quarter: 1, timeRemaining: 0 });
    expect(stateRef.current.gameState?.phase).toBe('game_over');
  });

  it('still opens the second quarter at 15:00 for a game that goes on', async () => {
    const { ctx, stateRef } = makeHarness(makeEngineState());

    await executePlayAsync({
      ...ctx,
      executeBackendPlay: vi.fn().mockResolvedValue(endOfQuarterOne('normal_play')),
    });

    expect(stateRef.current.gameState?.clock).toMatchObject({ quarter: 2, timeRemaining: 900 });
  });
});
