import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { playoffWeekOf } from '@endzone/shared/utils/playoffWeeks';
import { eq } from 'drizzle-orm';
import { expect, it, vi } from 'vitest';

import { careerSeasonForTest } from '../../../../testing/careerSeasonForTest';
import {
  expectNoAttemptLeftovers,
  expectSteeredGamesWhole,
  steeredGameIds,
  teamGamesForTest,
  teamResult,
} from '../../../../testing/scenarioChecksForTest';
import { scenarioRunForTest } from '../../../../testing/scenarioRunForTest';
import { readScenarioStanding } from '../scenarioStanding/readScenarioStanding';

const TEAM = 'team-kc';

async function expectAliveIn(db: Database, careerId: string, round: PlayoffRound) {
  const standing = await readScenarioStanding(db, careerId);
  expect(standing.position.stage).toBe('playoffs');
  expect(standing.position.week).toBe(playoffWeekOf(standing.position.totalWeeks, round));
  expect(standing.seed).not.toBeNull();
  expect(standing.finish).toBeNull();
  expect(standing.teamGame?.status).toBe('scheduled');
}

it('takes a career from week 1 to alive in each later round, then to the title', async () => {
  const db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await careerSeasonForTest(db, TEAM);
  const steered: string[] = [];

  for (const round of ['divisional', 'conference', 'super_bowl'] as const) {
    const run = await scenarioRunForTest(db, career.id, { kind: 'alive', round }, { perGame: 400 });
    expect(run.outcome).toEqual({ kind: 'reached' });
    await expectAliveIn(db, career.id, round);
    steered.push(...steeredGameIds(run.steps));
  }
  const title = await scenarioRunForTest(db, career.id, { kind: 'champion' }, { perGame: 400 });
  steered.push(...steeredGameIds(title.steps));

  expect(title.outcome).toEqual({ kind: 'reached' });
  expect((await readScenarioStanding(db, career.id)).finish).toBe('champion');
  const [season] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
  expect(season?.status).toBe('completed');
  const playoffGames = (await teamGamesForTest(db, career.seasonId, TEAM)).filter(
    (game) => game.playoffRound !== null
  );
  expect(playoffGames.every((game) => teamResult(game, TEAM) === 'W')).toBe(true);
  await expectSteeredGamesWhole(db, steered);
  await expectNoAttemptLeftovers(db, career.seasonId, TEAM);
}, 600_000);
