import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { playoffWeekOf } from '@endzone/shared/utils/playoffWeeks';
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

// Staying one win behind the leader can leave the team near .500, and Black Monday may then fire
// the coach after the last regular-season game, whatever the seed. This test is about steering.
vi.mock('../../../../domains/job/dismissalRule/dismissalRule', () => ({
  dismissalReason: () => null,
}));

it('takes a career from week 1 to alive in the Wild Card, then out of it', async () => {
  const db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await careerSeasonForTest(db, TEAM);

  const alive = await scenarioRunForTest(
    db,
    career.id,
    { kind: 'alive', round: 'wild_card' },
    { perGame: 400 }
  );

  expect(alive.outcome).toEqual({ kind: 'reached' });
  const atWildCard = await readScenarioStanding(db, career.id);
  expect(atWildCard.position.stage).toBe('playoffs');
  expect(atWildCard.position.week).toBe(playoffWeekOf(atWildCard.position.totalWeeks, 'wild_card'));
  expect(atWildCard.seed).toBeGreaterThanOrEqual(2);
  expect(atWildCard.seed).toBeLessThanOrEqual(7);
  expect(atWildCard.finish).toBeNull();
  expect(atWildCard.teamGame?.status).toBe('scheduled');
  const regular = (await teamGamesForTest(db, career.seasonId, TEAM)).filter(
    (game) => game.playoffRound === null
  );
  const results = regular.map((game) => teamResult(game, TEAM)).join('');
  // The last game is judged on the seeding, so it may be a loss that follows a loss.
  expect(results.slice(0, -1)).not.toContain('LL');

  const out = await scenarioRunForTest(
    db,
    career.id,
    { kind: 'eliminated', round: 'wild_card' },
    { perGame: 400 }
  );

  expect(out.outcome).toEqual({ kind: 'reached' });
  const after = await readScenarioStanding(db, career.id);
  expect(after.finish).toBe('wild_card');
  const wildCardGame = (await teamGamesForTest(db, career.seasonId, TEAM)).find(
    (game) => game.playoffRound === 'wild_card'
  )!;
  expect(teamResult(wildCardGame, TEAM)).toBe('L');
  await expectSteeredGamesWhole(db, [...steeredGameIds(alive.steps), ...steeredGameIds(out.steps)]);
  await expectNoAttemptLeftovers(db, career.seasonId, TEAM);
}, 600_000);
