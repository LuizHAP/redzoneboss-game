import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeAll, describe, expect, it } from 'vitest';

import { baseSeasonId } from './baseSeasonId';
import { buildDemoRosters } from './buildDemoRosters';
import { DemoGameFacade } from './demoGameFacade';
import { initialDemoSituation } from './initialDemoSituation';
import type { DemoPlayed, DemoSituation } from './types';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../backgroundGameSimulation/playExecutionService';

const KC = { id: 'team-kc', name: 'Kansas City', city: 'Kansas City', abbreviation: 'KCY' };
const PHI = { id: 'team-phi', name: 'Philadelphia', city: 'Philadelphia', abbreviation: 'PHL' };

let db: Database;
let facade: DemoGameFacade;

beforeAll(async () => {
  db = await createTestDatabase();
  const rosters = await buildDemoRosters(db, await baseSeasonId(db), KC, PHI);
  facade = new DemoGameFacade(JSON.parse(JSON.stringify(rosters)));
}, 60_000);

const idOf = (n: number) => `demo-00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

// The last play of the quarter: one second on the clock, the visitor's team kicked off to.
async function lastSnap(n: number, changes: Partial<DemoSituation> = {}): Promise<DemoPlayed> {
  const gameId = idOf(n);
  const kicked = await facade.playOpeningKickoff({
    gameId,
    situation: initialDemoSituation(gameId),
    receivingTeam: 'home',
  });
  return facade.playOneSnap({
    gameId,
    situation: { ...kicked.situation, timeRemaining: 1, ...changes },
    playType: 'auto',
    snap: kicked.nextSnap,
  });
}

async function sample(count: number, changes: Partial<DemoSituation> = {}) {
  const answers: DemoPlayed[] = [];
  for (let n = 0; n < count; n++) answers.push(await lastSnap(n, changes));
  return answers;
}

describe('the end of a demo quarter', () => {
  it('completes the game in quarter 1, with no overtime, on the last play', async () => {
    for (const answer of await sample(50)) {
      expect(answer.gameState).toMatchObject({ isCompleted: true, quarter: 1 });
      expect(answer.situation).toMatchObject({ isCompleted: true, isOvertime: false });
    }
  }, 60_000);

  it('counts the try of a touchdown on the last play and kicks off to no one', async () => {
    const goalLine = { possession: 'home' as const, yardLine: 99, down: 1, distance: 1 };
    const touchdowns = (await sample(200, goalLine)).filter(
      (answer) => answer.play.result === 'touchdown'
    );

    expect(touchdowns.length).toBeGreaterThan(0);
    for (const answer of touchdowns) {
      const types = answer.followUps.map((followUp) => followUp.playType);
      expect(types.some((type) => type === 'extra_point' || type === 'two_point_conversion')).toBe(
        true
      );
      expect(types).not.toContain('kickoff');
      expect(answer.gameState).toMatchObject({ isCompleted: true, quarter: 1 });
      expect(answer.gameState.homeScore).toBeGreaterThanOrEqual(6);
    }
  }, 60_000);

  it('ends a tied quarter tied, in quarter 1, with no overtime', async () => {
    const answers = await sample(50, { homeScore: 0, awayScore: 0 });
    const tied = answers.filter(
      (answer) => answer.gameState.homeScore === 0 && answer.gameState.awayScore === 0
    );

    expect(tied.length).toBeGreaterThan(0);
    for (const answer of tied) {
      expect(answer.gameState).toMatchObject({ isCompleted: true, quarter: 1 });
      expect(answer.situation.isOvertime).toBe(false);
    }
  }, 60_000);

  it('completes a quarter that ends on a safety in quarter 1', async () => {
    const ownGoalLine = { possession: 'home' as const, yardLine: 1, down: 1, distance: 10 };
    const safeties: DemoPlayed[] = [];
    for (let n = 0; n < 1500 && safeties.length < 3; n++) {
      const answer = await lastSnap(n, ownGoalLine);
      if (answer.gameState.awayScore === 2) safeties.push(answer);
    }

    expect(safeties.length).toBeGreaterThan(0);
    for (const answer of safeties) {
      expect(answer.gameState).toMatchObject({ isCompleted: true, quarter: 1 });
    }
  }, 120_000);
});

describe('a four-quarter game', () => {
  it('still plays quarters 2, 3 and 4 and completes in the fourth or later', async () => {
    const game = '99a970b3-d857-4694-ae94-eba6b3ea0ec8';
    const live = new BackgroundGameSimulationFacade(
      new PlayExecutionService(new DrizzlePlayerRepository(db)),
      db
    );
    await live.executeLiveOpeningKickoff(game, 'home');
    const quarters = new Set<number>();
    let last = 0;
    for (let snap = 0; snap < 400; snap++) {
      const { gameState } = await live.executeLivePlay(game, 'auto');
      quarters.add(gameState.quarter);
      last = gameState.quarter;
      if (gameState.isCompleted) break;
    }

    expect([...quarters]).toEqual(expect.arrayContaining([1, 2, 3, 4]));
    expect(last).toBeGreaterThanOrEqual(4);
  }, 240_000);
});
