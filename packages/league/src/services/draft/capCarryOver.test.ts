import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { expect, it, vi } from 'vitest';

import { autoCompleteDraft } from './autoCompleteDraft';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readLeaguePlayers } from '../../repositories/market/marketRows';
import {
  capOverages,
  minimumSigningsAfterDraft,
  type Holding,
} from '../../testing/capOveragesForTest';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { seededUuidForTest } from '../../testing/seededUuidForTest';
import { runOffseason } from '../offseason/runOffseason';

vi.mock('uuid', async () => {
  const { seededUuidForTest: seeded } = await import('../../testing/seededUuidForTest');
  return { ...(await vi.importActual<typeof import('uuid')>('uuid')), v4: () => seeded.v4() };
});

const COACH_TEAM = 'team-gb';

async function holdings(db: Database, careerId: string): Promise<Holding[]> {
  return (await readLeaguePlayers(db, careerId)).map(({ playerId, teamId, salary }) => ({
    playerId,
    teamId,
    salary,
  }));
}

function payrolls(players: readonly Holding[]): Map<string, number> {
  const byTeam = new Map<string, number>();
  for (const player of players) {
    if (player.teamId === null || player.teamId === COACH_TEAM) continue;
    byTeam.set(player.teamId, (byTeam.get(player.teamId) ?? 0) + player.salary);
  }
  return byTeam;
}

async function raisePayrollsToCap(db: Database, careerId: string, cap: number): Promise<void> {
  const players = await holdings(db, careerId);
  for (const [teamId, payroll] of payrolls(players)) {
    if (payroll >= cap) continue;
    const top = players
      .filter((player) => player.teamId === teamId)
      .sort((a, b) => b.salary - a.salary || a.playerId.localeCompare(b.playerId))[0]!;
    await db
      .update(careerPlayers)
      .set({ salary: top.salary + cap - payroll })
      .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, top.playerId)));
  }
}

it('accepts an AI team that carries its veteran-minimum signings over the cap into the next draft', async () => {
  seededUuidForTest.reseed('cap-carry-over');
  const db = await createTestDatabase();
  const rules = await new DrizzleLeagueRulesRepository(db).getRules();
  const career = await careerSeasonForTest(db, COACH_TEAM);

  let seasonId = career.seasonId;
  let signings = new Set<string>();
  for (let year = 1; year <= 5; year += 1) {
    await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, seasonId));
    const next = await runOffseason(db, career.id, seasonId, { coachRenewals: 'automatic' });
    await raisePayrollsToCap(db, career.id, rules.salaryCap);
    const before = await holdings(db, career.id);
    const enteredOver = [...payrolls(before).values()].some((payroll) => payroll > rules.salaryCap);
    await db.transaction((tx) => autoCompleteDraft(tx, career.id, next.seasonId));
    seasonId = next.seasonId;
    const after = await holdings(db, career.id);
    signings = minimumSigningsAfterDraft(
      signings,
      new Map(before.map((player) => [player.playerId, player])),
      after,
      rules.veteranMinimumSalary
    );
    if (!enteredOver) continue;

    const overages = capOverages(after, signings, rules.salaryCap, COACH_TEAM);
    expect(
      [...overages.keys()].map(
        (teamId) => `year ${year}: ${teamId} is over the cap beyond its veteran-minimum newcomers`
      )
    ).toEqual([]);
    return;
  }
  expect.fail('no AI team entered a draft over the cap, so the carried overage was never tested');
}, 120_000);
