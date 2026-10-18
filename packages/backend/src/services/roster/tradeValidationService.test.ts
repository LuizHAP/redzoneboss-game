import { leagueRules, players, teams } from '@endzone/database/schema/schema';
import { DrizzleLeagueRulesRepository } from '@endzone/league/repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { DrizzleTeamRepository } from '@endzone/league/repositories/team/drizzleTeamRepository';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { TradeValidationService } from './tradeValidationService';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

describe('a trade checked against the active roster limit in the database', () => {
  let db: Database;
  let service: TradeValidationService;
  let sourceTeamId: string;
  let targetTeamId: string;
  let sourceActive: number;
  let request: { targetTeamId: string; outgoingPlayerIds: string[]; incomingPlayerIds: string[] };

  const activeOf = (teamId: string) =>
    db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.teamId, teamId), eq(players.status, 'active')));

  beforeEach(async () => {
    db = await initTestDatabase();
    [sourceTeamId, targetTeamId] = (await db.select().from(teams).limit(2)).map(
      (team) => team.id
    ) as [string, string];
    const source = await activeOf(sourceTeamId);
    const target = await activeOf(targetTeamId);
    sourceActive = source.length;
    // Two players in for one out leaves the source team one player over its active count.
    request = {
      targetTeamId,
      outgoingPlayerIds: [source[0]!.id],
      incomingPlayerIds: [target[0]!.id, target[1]!.id],
    };
    service = new TradeValidationService(
      new DrizzlePlayerRepository(db),
      new DrizzleTeamRepository(db),
      new DrizzleLeagueRulesRepository(db)
    );
  });

  it('refuses the trade when it takes a team over the limit set in the database', async () => {
    await db.update(leagueRules).set({ activeRosterLimit: sourceActive });

    const result = await service.validateTrade(sourceTeamId, request);

    expect(result.errors).toContain(
      `Source team would exceed active roster limit (${sourceActive})`
    );
  });

  it('finds no roster problem when the limit set in the database leaves room', async () => {
    await db.update(leagueRules).set({ activeRosterLimit: sourceActive + 1 });

    const result = await service.validateTrade(sourceTeamId, request);

    expect(result.errors.filter((error) => error.includes('roster limit'))).toEqual([]);
  });
});
