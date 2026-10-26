import type { Game } from '@endzone/database/schema/games';
import type { TeamStats } from '@endzone/database/schema/seasons';
import type { Team } from '@endzone/database/schema/teams';

import { coinToss } from './coinToss';
import type { DivisionStanding } from './types';
import { winPercentage } from './winPercentage';

/**
 * Helper functions for standings tiebreaker logic
 */

/**
 * Build a division standing from team and stats
 */
export function buildStanding(team: Team, statsMap: Map<string, TeamStats>): DivisionStanding {
  const stats = statsMap.get(team.id);
  const wins = stats?.wins ?? 0;
  const losses = stats?.losses ?? 0;
  const ties = stats?.ties ?? 0;

  return {
    team,
    wins,
    losses,
    ties,
    pointsFor: stats?.pointsFor ?? 0,
    pointsAgainst: stats?.pointsAgainst ?? 0,
    winPercentage: winPercentage(wins, losses, ties),
    divisionRank: 0,
  };
}

/**
 * Sort standings by win percentage, then points for, then the season's coin toss
 */
export function sortByWinPercentage(
  standings: DivisionStanding[],
  seasonId = ''
): DivisionStanding[] {
  return standings.sort((a, b) => {
    if (b.winPercentage !== a.winPercentage) return b.winPercentage - a.winPercentage;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    return coinToss(seasonId, a.team.id) - coinToss(seasonId, b.team.id);
  });
}

/**
 * Group standings by win percentage for tiebreaking
 */
export function groupByWinPercentage(
  standings: DivisionStanding[]
): Map<number, DivisionStanding[]> {
  const grouped = new Map<number, DivisionStanding[]>();

  for (const standing of standings) {
    const key = Math.round(standing.winPercentage * 1000);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(standing);
  }

  return grouped;
}

/**
 * Resolve tiebreaker between two teams using head-to-head record
 */
export async function resolveHeadToHeadTiebreaker(
  team1: DivisionStanding,
  team2: DivisionStanding,
  seasonId: string,
  findHeadToHeadGames: (teamId1: string, teamId2: string, seasonId: string) => Promise<Game[]>
): Promise<DivisionStanding[]> {
  const games = await findHeadToHeadGames(team1.team.id, team2.team.id, seasonId);

  if (games.length === 0) {
    return sortByWinPercentage([team1, team2], seasonId);
  }

  let team1Wins = 0;
  let team2Wins = 0;

  for (const game of games) {
    if (game.status === 'completed') {
      if (game.homeScore > game.awayScore) {
        game.homeTeamId === team1.team.id ? team1Wins++ : team2Wins++;
      } else if (game.awayScore > game.homeScore) {
        game.awayTeamId === team1.team.id ? team1Wins++ : team2Wins++;
      }
    }
  }

  if (team1Wins > team2Wins) {
    return [team1, team2];
  } else if (team2Wins > team1Wins) {
    return [team2, team1];
  }

  return sortByWinPercentage([team1, team2], seasonId);
}
