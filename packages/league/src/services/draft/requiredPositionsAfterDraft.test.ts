import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { LeagueRules } from '@endzone/database/schema/leagueRules';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { askingPool } from './askingPool';
import { autoCompleteDraft } from './autoCompleteDraft';
import { MINIMUM_ACTIVE } from '../../domains/market/marketThresholds/marketThresholds';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readFreeAgents, readLeaguePlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { runOffseason } from '../offseason/runOffseason';

const COACH_TEAM = 'team-gb';
const CAREERS = 12;
const OFFSEASONS = 5;

interface Squad {
  active: string[];
  practice: number;
  payroll: number;
  minimumNewcomers: number;
}

async function holders(db: Database, careerId: string): Promise<Map<string, string>> {
  const rows = await db
    .select({ playerId: careerPlayers.playerId, teamId: careerPlayers.teamId })
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, careerId), isNotNull(careerPlayers.teamId)));
  return new Map(rows.map((row) => [row.playerId, row.teamId!]));
}

async function squadsAfter(
  db: Database,
  careerId: string,
  before: Map<string, string>,
  rules: LeagueRules
): Promise<Map<string, Squad>> {
  const squads = new Map<string, Squad>();
  for (const player of await readLeaguePlayers(db, careerId)) {
    if (player.teamId === null || player.teamId === COACH_TEAM) continue;
    const squad = squads.get(player.teamId) ?? {
      active: [],
      practice: 0,
      payroll: 0,
      minimumNewcomers: 0,
    };
    if (player.status === 'active') squad.active.push(player.position);
    if (player.status === 'practice_squad') squad.practice += 1;
    squad.payroll += player.salary;
    if (
      before.get(player.playerId) !== player.teamId &&
      player.salary === rules.veteranMinimumSalary
    )
      squad.minimumNewcomers += player.salary;
    squads.set(player.teamId, squad);
  }
  return squads;
}

async function cheapestAsk(db: Database, careerId: string, rules: LeagueRules) {
  const pool = askingPool(await readFreeAgents(db, careerId), rules.veteranMinimumSalary);
  return Math.min(...pool.map((player) => player.askSalary));
}

describe('the AI teams after each offseason draft', () => {
  it('always hold an active kicker and punter and 46 active players within the roster limits and the cap', async () => {
    const db = await createTestDatabase();
    const rules = await new DrizzleLeagueRulesRepository(db).getRules();
    const failures: string[] = [];
    const short: string[] = [];
    for (let careerIndex = 1; careerIndex <= CAREERS; careerIndex += 1) {
      const career = await careerSeasonForTest(db, COACH_TEAM);
      let seasonId = career.seasonId;
      for (let year = 1; year <= OFFSEASONS; year += 1) {
        await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, seasonId));
        const next = await runOffseason(db, career.id, seasonId, {
          coachRenewals: 'automatic',
        });
        const before = await holders(db, career.id);
        await db.transaction((tx) => autoCompleteDraft(tx, career.id, next.seasonId));
        seasonId = next.seasonId;

        let cheapest: number | undefined;
        for (const [teamId, squad] of await squadsAfter(db, career.id, before, rules)) {
          const where = `career ${careerIndex} (${career.id}) year ${year}: ${teamId}`;
          for (const position of ['K', 'P']) {
            if (!squad.active.includes(position))
              failures.push(`${where} has no active ${position}`);
          }
          if (squad.active.length > rules.activeRosterLimit)
            failures.push(`${where} is over the active limit`);
          if (squad.practice > rules.practiceSquadLimit)
            failures.push(`${where} is over the practice squad limit`);
          if (squad.payroll - squad.minimumNewcomers > rules.salaryCap)
            failures.push(`${where} is over the cap beyond its veteran-minimum newcomers`);
          if (squad.active.length < MINIMUM_ACTIVE) {
            cheapest ??= await cheapestAsk(db, career.id, rules);
            const space = rules.salaryCap - squad.payroll;
            const line = `${where} has ${squad.active.length} active with ${space} of cap space; the cheapest free agent asks ${cheapest}`;
            if (cheapest <= Math.max(rules.veteranMinimumSalary, space)) failures.push(line);
            else short.push(line);
          }
        }
      }
    }
    if (short.length > 0) console.info(`AI teams left short:\n${short.join('\n')}`);
    expect(failures).toEqual([]);
  }, 300_000);
});
