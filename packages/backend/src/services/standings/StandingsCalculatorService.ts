import type { DivisionStanding, ConferenceStanding, PlayoffSeed, TiebreakerResult } from './types';

import type { TeamStats } from '@/db/schema/seasons';
import type { Team } from '@/db/schema/teams';
import type { IGameRepository } from '@/repositories/game/IGameRepository';
import type { ISeasonRepository } from '@/repositories/season/ISeasonRepository';
import type { ITeamRepository, Conference, Division } from '@/repositories/team/ITeamRepository';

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

    const standings = teams.map((team) => this.buildStanding(team, statsMap));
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
      ...this.buildStanding(team, statsMap),
      divisionRank: 0,
      conferenceRank: 0,
    }));

    const sorted = this.applyConferenceTiebreakers(standings);
    return sorted.map((s, i) => ({ ...s, conferenceRank: i + 1 }));
  }

  async calculatePlayoffSeeds(seasonId: string, conference: Conference): Promise<PlayoffSeed[]> {
    const divisionWinners = await this.getDivisionWinners(seasonId, conference);
    const sortedWinners = this.sortByWinPercentage(divisionWinners);

    const allStandings = await this.calculateConferenceStandings(seasonId, conference);
    const wildCards = allStandings.filter(
      (s) => !sortedWinners.some((w) => w.team.id === s.team.id)
    );
    const sortedWildCards = this.sortByWinPercentage(wildCards).slice(0, 3);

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

  private buildStanding(team: Team, statsMap: Map<string, TeamStats>): DivisionStanding {
    const stats = statsMap.get(team.id);
    const wins = stats?.wins ?? 0;
    const losses = stats?.losses ?? 0;
    const ties = stats?.ties ?? 0;
    const totalGames = wins + losses + ties;
    return {
      team,
      wins,
      losses,
      ties,
      pointsFor: stats?.pointsFor ?? 0,
      pointsAgainst: stats?.pointsAgainst ?? 0,
      winPercentage: totalGames > 0 ? wins / totalGames : 0,
      divisionRank: 0,
    };
  }

  private sortByWinPercentage(standings: DivisionStanding[]): DivisionStanding[] {
    return standings.sort((a, b) => {
      if (b.winPercentage !== a.winPercentage) return b.winPercentage - a.winPercentage;
      return b.pointsFor - a.pointsFor;
    });
  }

  private async applyDivisionTiebreakers(
    standings: DivisionStanding[],
    seasonId: string
  ): Promise<DivisionStanding[]> {
    const grouped = this.groupByWinPercentage(standings);
    const result: DivisionStanding[] = [];

    for (const group of grouped.values()) {
      if (group.length === 1) {
        result.push(group[0]!);
      } else {
        const resolved = await this.resolveTiebreaker(group, seasonId);
        result.push(...resolved);
      }
    }

    return this.sortByWinPercentage(result);
  }

  private applyConferenceTiebreakers(standings: ConferenceStanding[]): ConferenceStanding[] {
    return this.sortByWinPercentage(standings) as ConferenceStanding[];
  }

  private groupByWinPercentage(standings: DivisionStanding[]): Map<number, DivisionStanding[]> {
    const grouped = new Map<number, DivisionStanding[]>();
    for (const standing of standings) {
      const key = Math.round(standing.winPercentage * 1000);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(standing);
    }
    return grouped;
  }

  private async resolveTiebreaker(
    tied: DivisionStanding[],
    seasonId: string
  ): Promise<DivisionStanding[]> {
    if (tied.length === 2) {
      const result = await this.applyHeadToHead(tied[0]!, tied[1]!, seasonId);
      if (result.winner !== null) {
        const winner = tied.find((t) => t.team.id === result.winner!.id)!;
        const loser = tied.find((t) => t.team.id !== result.winner!.id)!;
        if (winner && loser) return [winner, loser];
      }
    }
    return this.sortByWinPercentage(tied);
  }

  private async applyHeadToHead(
    team1: DivisionStanding,
    team2: DivisionStanding,
    seasonId: string
  ): Promise<TiebreakerResult> {
    const games = await this.gameRepo.findHeadToHeadGames(team1.team.id, team2.team.id, seasonId);
    if (games.length === 0) return { winner: null, reason: 'No head-to-head games' };

    let team1Wins = 0;
    let team2Wins = 0;

    for (const game of games) {
      if (game.homeScore > game.awayScore) {
        game.homeTeamId === team1.team.id ? team1Wins++ : team2Wins++;
      } else if (game.awayScore > game.homeScore) {
        game.awayTeamId === team1.team.id ? team1Wins++ : team2Wins++;
      }
    }

    if (team1Wins > team2Wins)
      return { winner: team1.team, reason: `Head-to-head: ${team1Wins}-${team2Wins}` };
    if (team2Wins > team1Wins)
      return { winner: team2.team, reason: `Head-to-head: ${team2Wins}-${team1Wins}` };
    return { winner: null, reason: 'Head-to-head tied' };
  }

  private async getDivisionWinners(
    seasonId: string,
    conference: Conference
  ): Promise<DivisionStanding[]> {
    const divisions: Division[] = ['North', 'South', 'East', 'West'];
    const winners: DivisionStanding[] = [];

    for (const division of divisions) {
      const divisionStandings = await this.calculateDivisionStandings(
        seasonId,
        conference,
        division
      );
      if (divisionStandings.length > 0) winners.push(divisionStandings[0]!);
    }

    return winners;
  }
}
