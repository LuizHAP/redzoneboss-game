import { leagueRules, players, teams } from '@endzone/database/schema/schema';
import { DrizzleLeagueRulesRepository } from '@endzone/league/repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { DrizzleTeamRepository } from '@endzone/league/repositories/team/drizzleTeamRepository';
import { beforeEach, describe, expect, it } from 'vitest';

import { RosterTransactionService } from './rosterTransactionService';
import { TradeValidationService } from './tradeValidationService';
import { TransactionExecutionService } from './transactionExecutionService';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

const FREE_AGENT = 'player-free-agent';

describe('signing a free agent under the league rules in the database', () => {
  let db: Database;
  let service: RosterTransactionService;
  let teamId: string;
  let payroll: number;
  let active: number;

  beforeEach(async () => {
    db = await initTestDatabase();
    teamId = (await db.select().from(teams).limit(1))[0]!.id;
    const playerRepo = new DrizzlePlayerRepository(db);
    const teamRepo = new DrizzleTeamRepository(db);
    const execution = new TransactionExecutionService(playerRepo);
    service = new RosterTransactionService(
      playerRepo,
      teamRepo,
      new TradeValidationService(playerRepo, teamRepo, new DrizzleLeagueRulesRepository(db)),
      execution,
      new DrizzleLeagueRulesRepository(db)
    );
    payroll = (await execution.calculateSalaryImpact(teamId)).currentSalary;
    active = (await playerRepo.findByTeamIdAndStatus(teamId, 'active')).length;
    await db.insert(players).values({
      id: FREE_AGENT,
      firstName: 'Free',
      lastName: 'Agent',
      position: 'WR',
      teamId: null,
      number: 99,
      age: 26,
      height: 72,
      weight: 200,
      college: 'None',
      overallRating: 70,
      salary: 0,
      contractYears: 0,
      status: 'free_agent',
    });
  });

  const sign = (salary: number) =>
    service.signPlayer(teamId, { playerId: FREE_AGENT, salary, contractYears: 1 });

  it('refuses a signing over the cap set in the database', async () => {
    await db
      .update(leagueRules)
      .set({ salaryCap: payroll + 500_000, salaryFloor: 1, activeRosterLimit: active + 1 });

    await expect(sign(1_000_000)).rejects.toThrow('would exceed salary cap by $500,000');
  });

  it('refuses a signing at the active roster limit set in the database', async () => {
    await db
      .update(leagueRules)
      .set({ salaryCap: payroll * 2, salaryFloor: 1, activeRosterLimit: active });

    await expect(sign(1_000_000)).rejects.toThrow(`Active roster limit (${active}) reached.`);
  });

  it('signs the player when both rules leave room', async () => {
    await db
      .update(leagueRules)
      .set({ salaryCap: payroll * 2, salaryFloor: 1, activeRosterLimit: active + 1 });

    const result = await sign(1_000_000);

    expect(result.player).toMatchObject({ teamId, status: 'active', salary: 1_000_000 });
    expect(result.salaryCap.newCapSpace).toBe(payroll * 2 - payroll - 1_000_000);
  });
});
