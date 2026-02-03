import type { IGameRepository } from '@/repositories/game/IGameRepository';
import type { ISeasonRepository } from '@/repositories/season/ISeasonRepository';
import type { ITeamRepository } from '@/repositories/team/ITeamRepository';
import { BadRequestError, NotFoundError } from '@/middleware/errorHandler';
import type {
  ScheduleGeneratorOptions,
  ScheduleResult,
} from './types';
import { groupTeamsByDivision, createNFLSchedule } from './scheduleHelper';

/**
 * ScheduleGeneratorService - Business logic for NFL schedule generation
 *
 * Generates a 17-week regular season schedule for 32 teams following NFL scheduling rules:
 * - Division matchups: 6 games (home and away vs 3 division rivals)
 * - Conference matchups: 4 games (vs one division in same conference)
 * - Inter-conference matchups: 4 games (vs one division in opposite conference)
 * - Same-place finish: 2 games (vs teams that finished in same place in other divisions)
 */
export class ScheduleGeneratorService {
  /**
   * @param gameRepo - Game repository for persisting games
   * @param teamRepo - Team repository for fetching teams
   * @param seasonRepo - Season repository for validating season exists
   */
  constructor(
    private readonly gameRepo: IGameRepository,
    private readonly teamRepo: ITeamRepository,
    private readonly seasonRepo: ISeasonRepository
  ) {}

  /**
   * Generate a complete NFL-style schedule for a season
   * @param options - Schedule generation options
   * @returns Schedule result with games, teams, and weeks counts
   * @throws SeasonNotFoundError if season doesn't exist
   * @throws InvalidTeamsError if not exactly 32 teams
   */
  async generate(options: ScheduleGeneratorOptions): Promise<ScheduleResult> {
    const { seasonId, startDate } = options;

    // Validate season exists
    const season = await this.seasonRepo.findById(seasonId);
    if (season === null) {
      throw new NotFoundError(`Season with ID '${seasonId}' not found`);
    }

    // Fetch and validate teams
    const allTeams = await this.teamRepo.findAll();
    if (allTeams.length !== 32) {
      throw BadRequestError('Expected 32 teams to generate schedule');
    }

    // Group teams by conference and division
    const teamsByDivision = groupTeamsByDivision(allTeams);

    // Generate games
    const gamesToCreate = createNFLSchedule(teamsByDivision, seasonId, startDate);

    // Persist all games in a transaction
    await this.gameRepo.createMany(gamesToCreate);

    return {
      gamesGenerated: gamesToCreate.length,
      teamsScheduled: allTeams.length,
      weeks: 17,
    };
  }
}
