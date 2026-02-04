import {
  sortByRecord,
  getDivisionWinners,
  getWildCards,
  createSeeding,
  generateWildCardGames,
  type ConferenceSeeding,
  type PlayoffSeeding,
} from './playoffHelper';

import { NotFoundError, BadRequestError } from '@/middleware/errorHandler';
import type { IGameRepository } from '@/repositories/game/IGameRepository';
import type { ISeasonRepository, TeamWithStats } from '@/repositories/season/ISeasonRepository';
import type { ITeamRepository } from '@/repositories/team/ITeamRepository';

/**
 * Playoff bracket generation result
 */
export interface PlayoffBracket {
  playoffGamesGenerated: number;
  afcSeeding: Array<{ seed: number; team: string; abbreviation: string }>;
  nfcSeeding: Array<{ seed: number; team: string; abbreviation: string }>;
}

/**
 * PlayoffService - Business logic for NFL playoff seeding and bracket generation
 *
 * Handles:
 * - Calculating playoff seeding based on regular season standings
 * - Identifying division winners and wild card teams
 * - Applying NFL tiebreaker rules
 * - Generating playoff bracket with Wild Card matchups
 */
export class PlayoffService {
  /**
   * @param gameRepo - Game repository for persisting playoff games
   * @param teamRepo - Team repository for fetching team data
   * @param seasonRepo - Season repository for season validation and team stats
   */
  constructor(
    private readonly gameRepo: IGameRepository,
    private readonly teamRepo: ITeamRepository,
    private readonly seasonRepo: ISeasonRepository
  ) {}

  /**
   * Calculate playoff seeding for a season
   * @param seasonId - Season ID
   * @returns Playoff seeding with division winners and wild cards for both conferences
   * @throws NotFoundError if season doesn't exist
   */
  async calculatePlayoffSeeding(seasonId: string): Promise<PlayoffSeeding> {
    // Get all teams with their stats
    const standingsData = await this.seasonRepo.findTeamsWithStats(seasonId);

    // Group by conference
    const afcTeams = standingsData.filter((t) => t.conference === 'AFC');
    const nfcTeams = standingsData.filter((t) => t.conference === 'NFC');

    // Calculate seeding for each conference
    const afcSeeding = this.calculateConferenceSeeding(afcTeams);
    const nfcSeeding = this.calculateConferenceSeeding(nfcTeams);

    return {
      seasonId,
      afc: afcSeeding,
      nfc: nfcSeeding,
    };
  }

  /**
   * Generate playoff bracket for a season
   * Creates Wild Card round games and updates season status to playoffs
   * @param seasonId - Season ID
   * @returns Playoff bracket with generated game count and seeding
   * @throws NotFoundError if season doesn't exist
   * @throws BadRequestError if season is not in valid state for playoffs
   */
  async generatePlayoffBracket(seasonId: string): Promise<PlayoffBracket> {
    // Validate season exists and is in valid state
    const season = await this.seasonRepo.findById(seasonId);
    if (season === null) {
      throw NotFoundError(`Season with ID '${seasonId}' not found`);
    }

    if (season.status !== 'regular' && season.status !== 'playoffs') {
      throw BadRequestError('Season must be in regular or playoffs status to generate bracket');
    }

    // Get playoff seeding
    const seeding = await this.calculatePlayoffSeeding(seasonId);

    // Generate Wild Card Round games (Week 18)
    const playoffGames = generateWildCardGames(seasonId, seeding);

    // Persist playoff games
    if (playoffGames.length > 0) {
      await this.gameRepo.createMany(playoffGames);
    }

    // Update season to playoffs status
    await this.seasonRepo.updateStatus(seasonId, 'playoffs', 18);

    return {
      playoffGamesGenerated: playoffGames.length,
      afcSeeding: seeding.afc.seeding.map((t) => ({
        seed: t.seed,
        team: t.teamName,
        abbreviation: t.abbreviation,
      })),
      nfcSeeding: seeding.nfc.seeding.map((t) => ({
        seed: t.seed,
        team: t.teamName,
        abbreviation: t.abbreviation,
      })),
    };
  }

  /**
   * Calculate playoff seeding for a single conference
   * @param conferenceTeams - Teams in the conference with their stats
   * @returns Conference seeding with division winners and wild cards
   * @private
   */
  private calculateConferenceSeeding(conferenceTeams: TeamWithStats[]): ConferenceSeeding {
    // Sort teams by record
    const sortedTeams = [...conferenceTeams].sort(sortByRecord);

    // Get division winners (best team in each division)
    const divisionWinners = getDivisionWinners(sortedTeams);

    // Get wild cards (best 3 non-division winners)
    const wildCards = getWildCards(sortedTeams, divisionWinners);

    // Create seeding with division winners seeded 1-4, wild cards 5-7
    const seeding = createSeeding(divisionWinners, wildCards);

    return {
      seeding,
      divisionWinners,
      wildCards,
    };
  }
}
