import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { and, eq, inArray } from 'drizzle-orm';

import type { SeededTeam } from '../../../domains/playoffs/types';
import { winPercentage } from '../../../domains/standings/winPercentage';

export interface RoundResults {
  winners: string[];
  losers: string[];
  lastDate: string;
}

export async function roundResults(
  tx: Database,
  seasonId: string,
  round: PlayoffRound
): Promise<RoundResults> {
  const played = await tx
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.playoffRound, round)));
  const results: RoundResults = { winners: [], losers: [], lastDate: '' };
  for (const game of played) {
    if (game.status !== 'completed' || game.homeScore === game.awayScore) {
      throw new Error(`Playoff game ${game.id} has no winner yet`);
    }
    const homeWon = game.homeScore > game.awayScore;
    results.winners.push(homeWon ? game.homeTeamId : game.awayTeamId);
    results.losers.push(homeWon ? game.awayTeamId : game.homeTeamId);
    if (game.scheduledDate > results.lastDate) results.lastDate = game.scheduledDate;
  }
  return results;
}

// The 1 seeds rest through the Wild Card round and join its winners.
export async function byeTeams(tx: Database, seasonId: string): Promise<string[]> {
  const rows = await tx
    .select({ teamId: teamStats.teamId })
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.playoffSeed, 1)));
  return rows.map((row) => row.teamId);
}

// The teams still alive, with what the next pairing needs to know about them.
export async function seededSurvivors(
  tx: Database,
  seasonId: string,
  teamIds: string[]
): Promise<SeededTeam[]> {
  if (teamIds.length === 0) return [];
  const rows = await tx
    .select({
      teamId: teams.id,
      conference: teams.conference,
      stadiumId: teams.stadiumId,
      seed: teamStats.playoffSeed,
      wins: teamStats.wins,
      losses: teamStats.losses,
      ties: teamStats.ties,
    })
    .from(teamStats)
    .innerJoin(teams, eq(teams.id, teamStats.teamId))
    .where(and(eq(teamStats.seasonId, seasonId), inArray(teamStats.teamId, teamIds)));
  return rows.map((row) => ({
    teamId: row.teamId,
    conference: row.conference,
    stadiumId: row.stadiumId,
    seed: row.seed ?? 7,
    winPercentage: winPercentage(row.wins, row.losses, row.ties),
  }));
}
