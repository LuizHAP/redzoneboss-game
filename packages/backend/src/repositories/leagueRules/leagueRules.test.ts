import { beforeEach, describe, expect, it } from 'vitest';

import { DrizzleLeagueRulesRepository } from './drizzleLeagueRulesRepository';

import type { Database } from '@/db/connection';
import { leagueRules } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

describe('DrizzleLeagueRulesRepository', () => {
  let db: Database;
  let repository: DrizzleLeagueRulesRepository;

  beforeEach(async () => {
    db = await initTestDatabase({ seed: false });
    repository = new DrizzleLeagueRulesRepository(db);
  });

  it('reads the rules the migrations bring, with the values the game used to hard-code', async () => {
    expect(await repository.getRules()).toMatchObject({
      id: 'default',
      salaryCap: 255_400_000,
      salaryFloor: 214_650_000,
      rookieMinimumSalary: 795_000,
      veteranMinimumSalary: 1_125_000,
      activeRosterLimit: 53,
      practiceSquadLimit: 16,
      regularSeasonWeeks: 18,
      playoffWildCardsPerConference: 3,
    });
  });

  it('says which rule set is missing instead of returning nothing', async () => {
    await db.delete(leagueRules);

    await expect(repository.getRules()).rejects.toThrow("League rules 'default' not found");
  });
});
