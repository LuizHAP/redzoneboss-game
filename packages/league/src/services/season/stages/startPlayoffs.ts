import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

import { insertRound } from './insertRound';
import { recordSeeds } from './recordSeeds';
import type { TeamPlacement } from './types';
import type { Conference, SeededTeam } from '../../../domains/playoffs/types';
import { wildCardPairings } from '../../../domains/playoffs/wildCardPairings/wildCardPairings';
import { StandingsCalculatorService } from '../../../domains/standings/standingsCalculatorService';
import { DrizzleGameRepository } from '../../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../../repositories/team/drizzleTeamRepository';

const CONFERENCES: readonly Conference[] = ['AFC', 'NFC'];

async function hasRound(tx: Database, seasonId: string): Promise<boolean> {
  const rows = await tx
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.playoffRound, 'wild_card')))
    .limit(1);
  return rows.length > 0;
}

// Closes the regular season: ranks the divisions, seeds 7 teams per conference and schedules the
// Wild Card round. Returns false when the round already exists.
export async function startPlayoffs(tx: Database, seasonId: string): Promise<boolean> {
  // Two requests for the same playoffs wait on this row, so the second sees the round.
  const [season] = await tx.select().from(seasons).where(eq(seasons.id, seasonId)).for('update');
  if (!season) throw new Error(`Season ${seasonId} not found`);
  if (await hasRound(tx, seasonId)) return false;

  const standings = new StandingsCalculatorService(
    new DrizzleTeamRepository(tx),
    new DrizzleSeasonRepository(tx),
    new DrizzleGameRepository(tx)
  );
  const placements: TeamPlacement[] = [];
  const seeded: SeededTeam[] = [];
  for (const conference of CONFERENCES) {
    const tables = await standings.calculateConferenceDivisions(seasonId, conference);
    const seeds = await standings.calculatePlayoffSeeds(seasonId, conference, tables);
    const seedOf = new Map(seeds.map((s) => [s.team.id, s.seed]));
    for (const table of tables) {
      for (const row of table) {
        placements.push({
          teamId: row.team.id,
          divisionRank: row.divisionRank,
          seed: seedOf.get(row.team.id) ?? null,
        });
      }
    }
    for (const s of seeds) {
      seeded.push({ teamId: s.team.id, conference, seed: s.seed, stadiumId: s.team.stadiumId });
    }
  }

  await recordSeeds(tx, seasonId, placements);
  const week = await insertRound(tx, season, 'wild_card', wildCardPairings(seeded));
  await tx
    .update(seasons)
    .set({ status: 'playoffs', currentWeek: week, updatedAt: new Date().toISOString() })
    .where(eq(seasons.id, seasonId));
  return true;
}
