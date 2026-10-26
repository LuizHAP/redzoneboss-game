import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull } from 'drizzle-orm';

import { startPlayoffs } from './stages/startPlayoffs';
import type { ConferenceSeeding, PlayoffBracket, PlayoffSeeding } from './types';
import { StandingsCalculatorService } from '../../domains/standings/standingsCalculatorService';
import { BadRequestError, NotFoundError } from '../../errors/apiError';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import type { TeamWithStats } from '../../repositories/season/iSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';

function conferenceSeeding(
  teams: TeamWithStats[],
  seedOf: Map<string, number>,
  conference: 'AFC' | 'NFC'
): ConferenceSeeding {
  const seeding = teams
    .filter((team) => team.conference === conference && seedOf.has(team.teamId))
    .map((team) => {
      const seed = seedOf.get(team.teamId)!;
      return {
        ...team,
        seed,
        type: seed <= 4 ? ('division_winner' as const) : ('wild_card' as const),
      };
    })
    .sort((a, b) => a.seed - b.seed);
  return {
    seeding,
    divisionWinners: seeding.filter((team) => team.type === 'division_winner'),
    wildCards: seeding.filter((team) => team.type === 'wild_card'),
  };
}

function toSummary(seeding: ConferenceSeeding): PlayoffBracket['afcSeeding'] {
  return seeding.seeding.map((t) => ({
    seed: t.seed,
    team: t.teamName,
    abbreviation: t.abbreviation,
  }));
}

// Seeds once the playoffs started are the ones recorded; before, the standings project them.
export class PlayoffService {
  constructor(private readonly db: Database) {}

  private async seeds(seasonId: string): Promise<Map<string, number>> {
    const recorded = await this.db
      .select({ teamId: teamStats.teamId, seed: teamStats.playoffSeed })
      .from(teamStats)
      .where(and(eq(teamStats.seasonId, seasonId), isNotNull(teamStats.playoffSeed)));
    if (recorded.length > 0) return new Map(recorded.map((row) => [row.teamId, row.seed!]));

    const standings = new StandingsCalculatorService(
      new DrizzleTeamRepository(this.db),
      new DrizzleSeasonRepository(this.db),
      new DrizzleGameRepository(this.db)
    );
    const projected = [
      ...(await standings.calculatePlayoffSeeds(seasonId, 'AFC')),
      ...(await standings.calculatePlayoffSeeds(seasonId, 'NFC')),
    ];
    return new Map(projected.map((seed) => [seed.team.id, seed.seed]));
  }

  async calculatePlayoffSeeding(seasonId: string): Promise<PlayoffSeeding> {
    const teams = await new DrizzleSeasonRepository(this.db).findTeamsWithStats(seasonId);
    const seedOf = await this.seeds(seasonId);
    return {
      seasonId,
      afc: conferenceSeeding(teams, seedOf, 'AFC'),
      nfc: conferenceSeeding(teams, seedOf, 'NFC'),
    };
  }

  async generatePlayoffBracket(seasonId: string): Promise<PlayoffBracket> {
    const season = await new DrizzleSeasonRepository(this.db).findById(seasonId);
    if (season === null) {
      throw NotFoundError(`Season with ID '${seasonId}' not found`);
    }
    if (season.status !== 'regular' && season.status !== 'playoffs') {
      throw BadRequestError('Season must be in regular or playoffs status to generate bracket');
    }

    const started = await this.db.transaction((tx) => startPlayoffs(tx, seasonId));
    const seeding = await this.calculatePlayoffSeeding(seasonId);
    return {
      playoffGamesGenerated: started ? 6 : 0,
      afcSeeding: toSummary(seeding.afc),
      nfcSeeding: toSummary(seeding.nfc),
    };
  }
}
