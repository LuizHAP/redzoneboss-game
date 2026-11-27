import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { autoCompleteDraft } from './autoCompleteDraft';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readLeaguePlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { runOffseason } from '../offseason/runOffseason';

const COACH_TEAM = 'team-gb';
const CAREERS = 12;
const OFFSEASONS = 5;

describe('the AI teams after each offseason draft', () => {
  it('always hold an active kicker and punter within the roster limits', async () => {
    const db = await createTestDatabase();
    const rules = await new DrizzleLeagueRulesRepository(db).getRules();
    const failures: string[] = [];
    for (let careerIndex = 1; careerIndex <= CAREERS; careerIndex += 1) {
      const career = await careerSeasonForTest(db, COACH_TEAM);
      let seasonId = career.seasonId;
      for (let year = 1; year <= OFFSEASONS; year += 1) {
        await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, seasonId));
        const next = await runOffseason(db, career.id, seasonId, {
          coachRenewals: 'automatic',
        });
        await db.transaction((tx) => autoCompleteDraft(tx, career.id, next.seasonId));
        seasonId = next.seasonId;

        const squads = new Map<string, { active: string[]; practice: number }>();
        for (const player of await readLeaguePlayers(db, career.id)) {
          if (player.teamId === null || player.teamId === COACH_TEAM) continue;
          const squad = squads.get(player.teamId) ?? { active: [], practice: 0 };
          if (player.status === 'active') squad.active.push(player.position);
          if (player.status === 'practice_squad') squad.practice += 1;
          squads.set(player.teamId, squad);
        }
        for (const [teamId, squad] of squads) {
          const where = `career ${careerIndex} (${career.id}) year ${year}: ${teamId}`;
          for (const position of ['K', 'P']) {
            if (!squad.active.includes(position))
              failures.push(`${where} has no active ${position}`);
          }
          if (squad.active.length > rules.activeRosterLimit)
            failures.push(`${where} is over the active limit`);
          if (squad.practice > rules.practiceSquadLimit)
            failures.push(`${where} is over the practice squad limit`);
        }
      }
    }
    expect(failures).toEqual([]);
  }, 300_000);
});
