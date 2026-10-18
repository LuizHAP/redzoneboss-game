import { leagueRules, players, teams } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { RosterValidationService } from './rosterValidationService';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';

describe('RosterValidationService with the league rules in the database', () => {
  let db: Database;
  let service: RosterValidationService;
  let teamId: string;
  let playerId: string;
  let active: number;

  beforeEach(async () => {
    db = await createTestDatabase();
    teamId = (await db.select().from(teams).limit(1))[0]!.id;
    const roster = await db
      .select()
      .from(players)
      .where(and(eq(players.teamId, teamId), eq(players.status, 'active')));
    playerId = roster[0]!.id;
    active = roster.length;
    service = new RosterValidationService(
      new DrizzlePlayerRepository(db),
      new DrizzleLeagueRulesRepository(db)
    );
  });

  it('accepts an active player while the roster is under the limit set in the database', async () => {
    await db.update(leagueRules).set({ activeRosterLimit: active });

    const result = await service.validateRosterEligibility(playerId, teamId, 'active');

    expect(result.errors).toEqual([]);
  });

  it('refuses an active player at the limit set in the database', async () => {
    await db.update(leagueRules).set({ activeRosterLimit: active - 1 });

    const result = await service.validateRosterEligibility(playerId, teamId, 'active');

    expect(result.errors).toEqual([`Active roster limit (${active - 1}) reached.`]);
  });

  it('refuses a practice squad move at the limit set in the database', async () => {
    await db.update(leagueRules).set({ practiceSquadLimit: 0 });

    const result = await service.validateRosterEligibility(playerId, teamId, 'practice_squad');

    expect(result.errors).toEqual(['Practice squad limit (0) reached.']);
  });

  it('checks the whole roster against the limits set in the database', async () => {
    await db.update(leagueRules).set({ activeRosterLimit: active });

    expect((await service.validateRosterLimits(teamId)).errors).toEqual([]);
  });
});
