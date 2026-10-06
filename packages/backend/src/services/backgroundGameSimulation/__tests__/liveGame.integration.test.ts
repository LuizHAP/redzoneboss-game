/**
 * Live game flow — integration test
 *
 * Drives a full live game through the REAL path a human plays today:
 *   POST /api/simulation/game/:gameId/play  ->  backgroundGameSimulation.executeLivePlay
 *
 * The frontend only ever sends run/pass (plus a 4th-down tactical decision);
 * kickoffs, extra points, quarter transitions, overtime and completion are all
 * handled inside executeLivePlay. This suite mirrors that contract and locks in
 * the invariants of the live engine so any change is validated against them.
 *
 * NOTE: the live game uses its own engine (playExecution/nflPlayLogic), which is
 * SEPARATE from the MatchEngine covered by scoringRealism.integration.test.ts.
 * This is the only automated coverage of that live path.
 *
 * Run with: npm run test --workspace=@endzone/backend -- liveGame.integration
 */
import { eq } from 'drizzle-orm';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { getDatabase } from '@/db/connection';
import { games, seasons, teams } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

const GAME_ID = 'live-integration-game';
const MAX_PLAYS = 600; // safety cap: a stalled clock/loop must fail, not hang

type PlayType = 'run' | 'pass' | 'punt' | 'field_goal';
type Tactical = 'punt' | 'field_goal' | 'go_for_it';

interface GameStateSnapshot {
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  down: number;
  distance: number;
  yardLine: number;
  possession: 'home' | 'away';
  isCompleted: boolean;
}

type LivePlayResponse = Awaited<ReturnType<typeof backgroundGameSimulation.executeLivePlay>>;

interface DrivenGame {
  snapshots: GameStateSnapshot[];
  responses: LivePlayResponse[];
  playCount: number;
  completed: boolean;
  finalHome: number;
  finalAway: number;
}

/** Mirrors the frontend: run/pass on downs 1-3, a tactical choice on 4th. */
function chooseCall(
  state: GameStateSnapshot,
  i: number
): { playType: PlayType; tactical?: Tactical } {
  if (state.down === 4) {
    // yardLine is 0 (own goal) .. 100 (opponent goal).
    if (state.yardLine >= 65) return { playType: 'field_goal', tactical: 'field_goal' };
    if (state.yardLine <= 55) return { playType: 'punt', tactical: 'punt' };
    return { playType: 'pass', tactical: 'go_for_it' };
  }
  return { playType: i % 2 === 0 ? 'pass' : 'run' };
}

async function driveLiveGame(): Promise<DrivenGame> {
  const snapshots: GameStateSnapshot[] = [];
  const responses: LivePlayResponse[] = [];
  let completed = false;
  let finalHome = 0;
  let finalAway = 0;

  // Seed the loop with a 1st-and-10 so the first call sends a normal play.
  let current: GameStateSnapshot = {
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: '15:00',
    down: 1,
    distance: 10,
    yardLine: 25,
    possession: 'home',
    isCompleted: false,
  };

  for (let i = 0; i < MAX_PLAYS; i++) {
    const { playType, tactical } = chooseCall(current, i);
    let result;
    try {
      result = await backgroundGameSimulation.executeLivePlay(GAME_ID, playType, tactical);
    } catch (err) {
      // The engine signals the end of the game by throwing.
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'Game is over' || msg === 'Game is already completed') {
        completed = true;
        break;
      }
      throw err;
    }

    responses.push(result);
    current = result.gameState as GameStateSnapshot;
    snapshots.push(current);
    finalHome = current.homeScore;
    finalAway = current.awayScore;

    if (current.isCompleted) {
      completed = true;
      break;
    }
  }

  return { snapshots, responses, playCount: snapshots.length, completed, finalHome, finalAway };
}

describe('Live game flow (executeLivePlay end-to-end)', () => {
  let game: DrivenGame;

  beforeAll(async () => {
    const db = await initTestDatabase();
    const season = (await db.select().from(seasons).limit(1))[0];
    const teamRows = await db.select().from(teams).limit(2);
    if (!season || teamRows.length < 2) {
      throw new Error('Seed did not produce a season and two teams');
    }

    await db.insert(games).values({
      id: GAME_ID,
      homeTeamId: teamRows[0]!.id,
      awayTeamId: teamRows[1]!.id,
      stadiumId: teamRows[0]!.stadiumId!,
      seasonId: season.id,
      scheduledDate: new Date().toISOString(),
      week: 1,
      status: 'scheduled',
      homeScore: 0,
      awayScore: 0,
      quarter: 0,
      timeRemaining: '15:00',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    game = await driveLiveGame();
  }, 120000);

  afterAll(async () => {
    await backgroundGameSimulation.stopAll().catch(() => {});
  });

  it('runs plays without erroring and produces state each play', () => {
    expect(game.snapshots.length).toBeGreaterThan(10);
  });

  it('completes within the play cap (no stalled clock / infinite loop)', () => {
    expect(game.completed).toBe(true);
    expect(game.playCount).toBeLessThan(MAX_PLAYS);
  });

  it('every play keeps down/distance/field position within legal bounds', () => {
    for (const s of game.snapshots) {
      expect(s.down).toBeGreaterThanOrEqual(1);
      expect(s.down).toBeLessThanOrEqual(4);
      expect(s.distance).toBeGreaterThanOrEqual(0);
      expect(s.yardLine).toBeGreaterThanOrEqual(0);
      expect(s.yardLine).toBeLessThanOrEqual(100);
      expect(['home', 'away']).toContain(s.possession);
    }
  });

  it('the clock stays within regulation/overtime quarters', () => {
    for (const s of game.snapshots) {
      expect(s.quarter).toBeGreaterThanOrEqual(1);
      expect(s.quarter).toBeLessThanOrEqual(5); // 1-4 + one OT period
    }
  });

  it('scores never decrease across the game', () => {
    let prevHome = 0;
    let prevAway = 0;
    for (const s of game.snapshots) {
      expect(s.homeScore).toBeGreaterThanOrEqual(prevHome);
      expect(s.awayScore).toBeGreaterThanOrEqual(prevAway);
      prevHome = s.homeScore;
      prevAway = s.awayScore;
    }
  });

  it('the final score is a possible football score', () => {
    for (const score of [game.finalHome, game.finalAway]) {
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).not.toBe(1); // 1 point alone is impossible
    }
  });

  // The response carried the play alone: the try after a touchdown, the kickoff that followed
  // and a safety's 2 points never reached the screen, whose score jumped by points no play
  // showed.
  it('explains every change of score with the plays it sends', () => {
    let home = 0;
    let away = 0;
    for (const { play, followUps, gameState } of game.responses) {
      for (const scored of [play, ...followUps]) {
        if (scored.scoringTeam === 'home') home += scored.points;
        if (scored.scoringTeam === 'away') away += scored.points;
      }
      expect([home, away], `${play.quarter} ${play.time} ${play.description}`).toEqual([
        gameState.homeScore,
        gameState.awayScore,
      ]);
    }
  });

  // The away team's spot was read as the home team's: away at its own 25 showed "Opp 25".
  it('labels the ball from the side of the team that has it', () => {
    for (const { nextDown } of game.responses) {
      const { yardLine } = nextDown;
      const expected =
        yardLine === 50 ? 'Midfield' : yardLine < 50 ? `Own ${yardLine}` : `Opp ${100 - yardLine}`;
      expect(nextDown.fieldPosition, nextDown.possession).toBe(expected);
    }
  });

  it('marks every score as a highlight and follows a touchdown with its try', () => {
    for (const { play, followUps, gameState } of game.responses) {
      for (const scored of [play, ...followUps]) {
        if (scored.points > 0 && scored.playType !== 'extra_point') {
          expect(scored.highlight, scored.description).not.toBeNull();
        }
      }
      if (play.points === 6 && !gameState.isCompleted) {
        expect(
          followUps.some((next) => ['extra_point', 'two_point_conversion'].includes(next.playType)),
          play.description
        ).toBe(true);
      }
    }
  });

  it('persists the completed game to the database', async () => {
    const db = getDatabase()!;
    const row = (await db.select().from(games).where(eq(games.id, GAME_ID)))[0];
    expect(row).toBeDefined();
    expect(row!.status).toBe('completed');
  });
});
