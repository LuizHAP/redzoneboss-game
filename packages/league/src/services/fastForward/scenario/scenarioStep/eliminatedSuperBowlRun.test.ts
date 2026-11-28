import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { PLAYOFF_ROUNDS } from '@endzone/shared/utils/playoffWeeks';
import { and, eq } from 'drizzle-orm';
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
const ROUND: PlayoffRound = 'super_bowl';

it('takes a career from week 1 to out in the super_bowl round, every earlier playoff game won', async () => {
  const db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await careerSeasonForTest(db, TEAM);

  const run = await scenarioRunForTest(
    db,
    career.id,
    { kind: 'eliminated', round: ROUND },
    { perGame: 400 }
  );

  expect(run.outcome).toEqual({ kind: 'reached' });
  const standing = await readScenarioStanding(db, career.id);
  expect(standing.finish).toBe(ROUND);
  const last = run.steps.at(-1)!.step;
  expect(last.closed).toMatchObject({ kind: 'week' });
  const playoffGames = (await teamGamesForTest(db, career.seasonId, TEAM)).filter(
    (game) => game.playoffRound !== null
  );
  expect(playoffGames.at(-1)?.playoffRound).toBe(ROUND);
  expect(teamResult(playoffGames.at(-1)!, TEAM)).toBe('L');
  const earlier = PLAYOFF_ROUNDS.slice(0, PLAYOFF_ROUNDS.indexOf(ROUND));
  for (const game of playoffGames.slice(0, -1)) {
    expect(earlier).toContain(game.playoffRound);
    expect(teamResult(game, TEAM)).toBe('W');
  }
  expect(playoffGames.length).toBeGreaterThanOrEqual(earlier.length);
  const [season] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
  expect(season?.status).toBe('completed');
  const [champion] = await db
    .select()
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, career.seasonId), eq(teamStats.playoffFinish, 'champion')));
  expect(champion?.teamId).not.toBe(TEAM);
  await expectSteeredGamesWhole(db, steeredGameIds(run.steps));
  await expectNoAttemptLeftovers(db, career.seasonId, TEAM);
}, 600_000);
