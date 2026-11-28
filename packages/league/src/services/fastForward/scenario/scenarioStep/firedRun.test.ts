import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { expect, it, vi } from 'vitest';

import { OFFERS } from '../../../../domains/job/jobThresholds/jobThresholds';
import { careerSeasonForTest } from '../../../../testing/careerSeasonForTest';
import {
  expectNoAttemptLeftovers,
  expectSteeredGamesWhole,
  steeredGameIds,
  teamGamesForTest,
  teamResult,
} from '../../../../testing/scenarioChecksForTest';
import { scenarioRunForTest } from '../../../../testing/scenarioRunForTest';
import { loadDismissal } from '../../../job/loadDismissal';
import { readScenarioStanding } from '../scenarioStanding/readScenarioStanding';

const TEAM = 'team-kc';
const EARLIEST_DISMISSAL_WEEK = 7;

it('takes a career from week 1 to its coach dismissed, every team game lost', async () => {
  const db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await careerSeasonForTest(db, TEAM);

  const run = await scenarioRunForTest(db, career.id, { kind: 'fired' }, { perGame: 400 });

  expect(run.outcome).toEqual({ kind: 'reached' });
  const last = run.steps.at(-1)!.step;
  expect(last.dismissal).not.toBeNull();
  const week = last.closed.kind === 'week' ? last.closed.week : 0;
  expect(week).toBeGreaterThanOrEqual(EARLIEST_DISMISSAL_WEEK);
  const standing = await readScenarioStanding(db, career.id);
  expect(standing.position.week).toBe(week + 1);
  const teamGames = await teamGamesForTest(db, career.seasonId, TEAM);
  const played = teamGames.filter((game) => game.status === 'completed');
  expect(played.every((game) => teamResult(game, TEAM) === 'L')).toBe(true);
  expect(played.every((game) => game.week <= week)).toBe(true);
  expect(teamGames.filter((game) => game.week > week).every((g) => g.status === 'scheduled')).toBe(
    true
  );
  const dismissal = await loadDismissal(db, career.id);
  expect(dismissal?.week).toBe(week);
  expect(dismissal?.offers.length).toBeGreaterThanOrEqual(OFFERS.MIN);
  await expectSteeredGamesWhole(db, steeredGameIds(run.steps));
  await expectNoAttemptLeftovers(db, career.seasonId, TEAM);
}, 600_000);
