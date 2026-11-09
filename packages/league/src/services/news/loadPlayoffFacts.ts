import type { Database } from '@endzone/database/types';

import type { PlayoffFacts } from '../../domains/news/types';
import { StandingsCalculatorService } from '../../domains/standings/standingsCalculatorService';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';

export async function loadPlayoffFacts(db: Database, seasonId: string): Promise<PlayoffFacts> {
  const standings = new StandingsCalculatorService(
    new DrizzleTeamRepository(db),
    new DrizzleSeasonRepository(db),
    new DrizzleGameRepository(db)
  );
  const facts: PlayoffFacts = { divisionWinners: [], topSeeds: [] };
  for (const conference of ['AFC', 'NFC'] as const) {
    const tables = await standings.calculateConferenceDivisions(seasonId, conference);
    for (const table of tables) {
      const winner = table[0];
      if (!winner) continue;
      facts.divisionWinners.push({
        teamId: winner.team.id,
        conference,
        division: winner.team.division,
        wins: winner.wins,
        losses: winner.losses,
        ties: winner.ties,
      });
    }
    const [top] = await standings.calculatePlayoffSeeds(seasonId, conference, tables);
    if (top) {
      facts.topSeeds.push({
        teamId: top.team.id,
        conference,
        wins: top.wins,
        losses: top.losses,
        ties: top.ties,
      });
    }
  }
  return facts;
}
