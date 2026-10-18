import { leagueRules } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { DrizzleLeagueRulesRepository } from './drizzleLeagueRulesRepository';

describe('DrizzleLeagueRulesRepository', () => {
  let db: Database;
  let repository: DrizzleLeagueRulesRepository;

  beforeEach(async () => {
    db = await createTestDatabase({ seed: false });
    repository = new DrizzleLeagueRulesRepository(db);
  });

  it('reads the rules the migrations bring, with the 2026 cap and roster limits', async () => {
    expect(await repository.getRules()).toMatchObject({
      id: 'default',
      salaryCap: 301_100_000,
      salaryFloor: 253_050_000,
      rookieMinimumSalary: 795_000,
      veteranMinimumSalary: 1_125_000,
      activeRosterLimit: 55,
      practiceSquadLimit: 17,
      regularSeasonWeeks: 18,
      playoffWildCardsPerConference: 3,
    });
  });

  it('says which rule set is missing instead of returning nothing', async () => {
    await db.delete(leagueRules);

    await expect(repository.getRules()).rejects.toThrow("League rules 'default' not found");
  });
});
