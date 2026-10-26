import {
  buildStanding,
  groupByWinPercentage,
  resolveHeadToHeadTiebreaker,
  sortByWinPercentage,
} from './tiebreakerHelper';
import type { ConferenceStanding, DivisionStanding, PlayoffSeed } from './types';
import type { IGameRepository } from '../../repositories/game/iGameRepository';
import type { ISeasonRepository } from '../../repositories/season/iSeasonRepository';
import type {
  ITeamRepository,
  Conference,
  Division,
} from '../../repositories/team/iTeamRepository';

const DIVISIONS: readonly Division[] = ['North', 'South', 'East', 'West'];

export class StandingsCalculatorService {
  constructor(
    private readonly teamRepo: ITeamRepository,
    private readonly seasonRepo: ISeasonRepository,
    private readonly gameRepo: IGameRepository
  ) {}

  async calculateDivisionStandings(
    seasonId: string,
    conference: Conference,
    division: Division
  ): Promise<DivisionStanding[]> {
    const teams = await this.teamRepo.findByDivision(conference, division);
    const teamStatsList = await this.seasonRepo.findTeamStatsBySeason(seasonId);
    const statsMap = new Map(teamStatsList.map((s) => [s.teamId, s]));

    const standings = teams.map((team) => buildStanding(team, statsMap));
    const sortedStandings = await this.applyDivisionTiebreakers(standings, seasonId);

    return sortedStandings.map((s, i) => ({ ...s, divisionRank: i + 1 }));
  }

  async calculateConferenceStandings(
    seasonId: string,
    conference: Conference
  ): Promise<ConferenceStanding[]> {
    const teams = await this.teamRepo.findByConference(conference);
    const teamStatsList = await this.seasonRepo.findTeamStatsBySeason(seasonId);
    const statsMap = new Map(teamStatsList.map((s) => [s.teamId, s]));

    const standings = teams.map((team) => ({
      ...buildStanding(team, statsMap),
      divisionRank: 0,
      conferenceRank: 0,
    }));

    const sorted = this.applyConferenceTiebreakers(standings, seasonId);
    return sorted.map((s, i) => ({ ...s, conferenceRank: i + 1 }));
  }

  // A conference's four division tables, North, South, East and West.
  async calculateConferenceDivisions(
    seasonId: string,
    conference: Conference
  ): Promise<DivisionStanding[][]> {
    const tables: DivisionStanding[][] = [];
    for (const division of DIVISIONS) {
      tables.push(await this.calculateDivisionStandings(seasonId, conference, division));
    }
    return tables;
  }

  // Seeds from the division tables when the caller already has them.
  async calculatePlayoffSeeds(
    seasonId: string,
    conference: Conference,
    divisionTables?: DivisionStanding[][]
  ): Promise<PlayoffSeed[]> {
    const tables =
      divisionTables ?? (await this.calculateConferenceDivisions(seasonId, conference));
    const divisionWinners = tables.flatMap((table) => table.slice(0, 1));
    const sortedWinners = sortByWinPercentage(divisionWinners, seasonId);

    const allStandings = await this.calculateConferenceStandings(seasonId, conference);
    const wildCards = allStandings.filter(
      (s) => !sortedWinners.some((w) => w.team.id === s.team.id)
    );
    const sortedWildCards = sortByWinPercentage(wildCards, seasonId).slice(0, 3);

    const seeds: PlayoffSeed[] = [
      ...sortedWinners.map((w, i) => ({
        ...w,
        seed: i + 1,
        isDivisionWinner: true,
        conferenceRank: i + 1,
      })),
      ...sortedWildCards.map((w, i) => ({
        ...w,
        seed: i + 5,
        isDivisionWinner: false,
        conferenceRank: i + 5,
      })),
    ];

    return seeds.sort((a, b) => a.seed - b.seed);
  }

  async getLeagueRankings(seasonId: string): Promise<ConferenceStanding[]> {
    const afcStandings = await this.calculateConferenceStandings(seasonId, 'AFC');
    const nfcStandings = await this.calculateConferenceStandings(seasonId, 'NFC');

    const allStandings = [...afcStandings, ...nfcStandings];
    return sortByWinPercentage(allStandings, seasonId) as ConferenceStanding[];
  }

  private async applyDivisionTiebreakers(
    standings: DivisionStanding[],
    seasonId: string
  ): Promise<DivisionStanding[]> {
    const grouped = groupByWinPercentage(standings);
    const result: DivisionStanding[] = [];

    // Best record first; within a group the order head-to-head decided stands.
    const byRecord = [...grouped.entries()].sort(([a], [b]) => b - a).map(([, group]) => group);
    for (const group of byRecord) {
      if (group.length === 1) {
        result.push(group[0]!);
      } else if (group.length === 2) {
        const resolved = await resolveHeadToHeadTiebreaker(
          group[0]!,
          group[1]!,
          seasonId,
          (t1, t2, sid) => this.gameRepo.findHeadToHeadGames(t1, t2, sid)
        );
        result.push(...resolved);
      } else {
        result.push(...sortByWinPercentage(group, seasonId));
      }
    }

    return result;
  }

  private applyConferenceTiebreakers(
    standings: ConferenceStanding[],
    seasonId: string
  ): ConferenceStanding[] {
    return sortByWinPercentage(standings, seasonId) as ConferenceStanding[];
  }
}
