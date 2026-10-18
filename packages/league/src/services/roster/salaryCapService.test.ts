import { leagueRules, players, teams } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { SalaryCapService } from './salaryCapService';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';

describe('SalaryCapService with the league rules in the database', () => {
  let db: Database;
  let service: SalaryCapService;
  let teamId: string;
  let payroll: number;

  beforeEach(async () => {
    db = await createTestDatabase();
    teamId = (await db.select().from(teams).limit(1))[0]!.id;
    service = new SalaryCapService(
      new DrizzlePlayerRepository(db),
      new DrizzleLeagueRulesRepository(db)
    );
    payroll = (
      await db.select({ salary: players.salary }).from(players).where(eq(players.teamId, teamId))
    ).reduce((sum, player) => sum + player.salary, 0);
  });

  it('reports the cap set in the database', async () => {
    await db.update(leagueRules).set({ salaryCap: payroll - 1, salaryFloor: 1 });

    expect(await service.getSalaryCapInfo(teamId)).toMatchObject({
      teamCap: payroll - 1,
      capSpace: -1,
      isOverCap: true,
    });
  });

  it('reports a team under the floor set in the database', async () => {
    await db.update(leagueRules).set({ salaryCap: payroll + 2, salaryFloor: payroll + 1 });

    expect(await service.getSalaryCapInfo(teamId)).toMatchObject({
      minimumSpend: payroll + 1,
      isOverCap: false,
      isUnderFloor: true,
    });
  });

  it('projects a signing against the cap set in the database', async () => {
    await db.update(leagueRules).set({ salaryCap: payroll + 1000, salaryFloor: 1 });

    expect(await service.calculateCapImpact(teamId, 1500, 'add')).toMatchObject({
      newCapSpace: -500,
      isOverCap: true,
    });
  });
});
