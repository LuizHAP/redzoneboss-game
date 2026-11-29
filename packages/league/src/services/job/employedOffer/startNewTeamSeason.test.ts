import { careerSeasonGoals } from '@endzone/database/schema/careerJob';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { startNewTeamSeason } from './startNewTeamSeason';
import { JOB_START } from '../../../domains/job/jobThresholds/jobThresholds';
import { goalForRank } from '../../../domains/job/seasonGoal/seasonGoal';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { employedOfferForTest } from '../../../testing/employedOfferForTest';
import { loadTeamStrength } from '../loadTeamStrength';

let db: Database;
let careerId: string;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  careerId = career.id;
  seasonId = career.seasonId;
});

const goals = () => db.select().from(careerSeasonGoals);

describe('startNewTeamSeason', () => {
  it('writes the next season goal of a moved offer with the new-team trust', async () => {
    await employedOfferForTest(db, careerId, seasonId, {
      status: 'taken',
      movedAt: new Date().toISOString(),
    });

    await startNewTeamSeason(db, careerId, seasonId, seasonId);

    const row = (await goals()).find((goal) => goal.teamId === 'team-kc');
    const rank = (await loadTeamStrength(db, seasonId)).get('team-kc')!;
    expect(row).toMatchObject({
      careerId,
      startTrust: JOB_START.NEW_TEAM,
      goal: goalForRank(rank),
    });
  });

  it('writes nothing for an offer that was not moved or not taken', async () => {
    await employedOfferForTest(db, careerId, seasonId, { status: 'taken' });

    await startNewTeamSeason(db, careerId, seasonId, seasonId);

    expect((await goals()).filter((goal) => goal.teamId === 'team-kc')).toEqual([]);
  });
});
