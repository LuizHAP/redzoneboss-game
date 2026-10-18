import { leagueRules, players, teams } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { RosterService } from './rosterService';
import { RosterValidationService } from './rosterValidationService';
import { SalaryCapService } from './salaryCapService';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';

describe('the team roster with the league rules in the database', () => {
  let db: Database;
  let service: RosterService;
  let teamId: string;
  let payroll: number;

  beforeEach(async () => {
    db = await createTestDatabase();
    teamId = (await db.select().from(teams).limit(1))[0]!.id;
    const playerRepo = new DrizzlePlayerRepository(db);
    const rulesRepo = new DrizzleLeagueRulesRepository(db);
    service = new RosterService(
      playerRepo,
      new DrizzleTeamRepository(db),
      new SalaryCapService(playerRepo, rulesRepo),
      new RosterValidationService(playerRepo, rulesRepo),
      rulesRepo
    );
    payroll = (
      await db.select({ salary: players.salary }).from(players).where(eq(players.teamId, teamId))
    ).reduce((sum, player) => sum + player.salary, 0);
  });

  it('shows the limits and the cap set in the database', async () => {
    await db.update(leagueRules).set({
      activeRosterLimit: 60,
      practiceSquadLimit: 10,
      salaryCap: payroll + 1000,
      salaryFloor: 1,
    });

    const result = await service.getTeamRoster({ teamId });

    expect(result.rosterCounts).toMatchObject({ maxActive: 60, maxPracticeSquad: 10 });
    expect(result.salaryCap).toMatchObject({ teamCap: payroll + 1000, capSpace: 1000 });
  });
});
