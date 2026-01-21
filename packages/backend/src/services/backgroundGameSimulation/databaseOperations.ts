import { eq, and } from 'drizzle-orm';
import { getDatabase } from '@/db/connection';
import { games, teams, plays, teamGameStats, teamStats } from '@/db/schema';
import { v4 as uuidv4 } from 'uuid';
import type { BackgroundGameWorker, PlayResult } from './types';
import { formatTimeRemaining } from './simulationControl';

export async function loadWeekGames(week: number, seasonId: string): Promise<typeof games.$inferSelect[]> {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  return await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        eq(games.status, 'scheduled')
      )
    );
}

export async function getTeamAbbreviation(teamId: string): Promise<string> {
  try {
    const db = getDatabase();
    if (!db) return teamId.substring(5, 8).toUpperCase();

    const result = await db
      .select({ abbreviation: teams.abbreviation })
      .from(teams)
      .where(eq(teams.id, teamId))
      .limit(1);

    return result[0]?.abbreviation || teamId.substring(5, 8).toUpperCase();
  } catch {
    return teamId.substring(5, 8).toUpperCase();
  }
}

export async function updateGameStatus(
  gameId: string,
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed'
): Promise<void> {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  await db
    .update(games)
    .set({
      status,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(games.id, gameId));
}

export async function insertPlay(
  worker: BackgroundGameWorker,
  playType: string,
  playResult: PlayResult,
  isScoring: boolean
): Promise<void> {
  const db = getDatabase();
  if (!db) return;

  const timeStr = formatTimeRemaining(worker.timeRemaining);

  await db.insert(plays).values({
    id: uuidv4(),
    gameId: worker.gameId,
    quarter: worker.quarter,
    time: timeStr,
    down: worker.down,
    distance: worker.distance,
    yardLine: worker.yardLine,
    playType: playType as 'run' | 'pass' | 'punt' | 'field_goal' | 'kickoff' | 'extra_point' | 'two_point_conversion' | 'kneel' | 'spike',
    result: playResult.result,
    yardsGained: playResult.yards,
    playerId: playResult.playerId || null,
    description: playResult.description,
    teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
    isScoring,
  });
}

export async function updateGameState(worker: BackgroundGameWorker): Promise<void> {
  const db = getDatabase();
  if (!db) return;

  const timeRemaining = formatTimeRemaining(worker.timeRemaining);

  try {
    await db
      .update(games)
      .set({
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(games.id, worker.gameId));
  } catch (error) {
    console.error(`[BackgroundSim] Error updating game ${worker.gameId}:`, error);
  }
}

export async function insertTeamGameStats(
  worker: BackgroundGameWorker,
  formatSeconds: (s: number) => string
): Promise<void> {
  const db = getDatabase();
  if (!db) return;

  const homeStatsWithFG = {
    id: uuidv4(),
    gameId: worker.gameId,
    teamId: worker.homeTeamId,
    totalYards: worker.homeStats.totalYards,
    passingYards: worker.homeStats.passingYards,
    rushingYards: worker.homeStats.rushingYards,
    passingTouchdowns: 0,
    rushingTouchdowns: 0,
    receivingTouchdowns: 0,
    fieldGoalsMade: worker.homeStats.fieldGoalsMade as any,
    fieldGoalsAttempted: worker.homeStats.fieldGoalsAttempted as any,
    turnovers: worker.homeStats.turnovers,
    timeOfPossession: formatSeconds(worker.homeStats.timeOfPossessionSeconds),
    firstDowns: worker.homeStats.firstDowns,
    thirdDownConversions: worker.homeStats.thirdDownConversions,
    thirdDownAttempts: worker.homeStats.thirdDownAttempts,
    penalties: worker.homeStats.penalties,
    penaltyYards: worker.homeStats.penaltyYards,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const awayStatsWithFG = {
    id: uuidv4(),
    gameId: worker.gameId,
    teamId: worker.awayTeamId,
    totalYards: worker.awayStats.totalYards,
    passingYards: worker.awayStats.passingYards,
    rushingYards: worker.awayStats.rushingYards,
    passingTouchdowns: 0,
    rushingTouchdowns: 0,
    receivingTouchdowns: 0,
    fieldGoalsMade: worker.awayStats.fieldGoalsMade as any,
    fieldGoalsAttempted: worker.awayStats.fieldGoalsAttempted as any,
    turnovers: worker.awayStats.turnovers,
    timeOfPossession: formatSeconds(worker.awayStats.timeOfPossessionSeconds),
    firstDowns: worker.awayStats.firstDowns,
    thirdDownConversions: worker.awayStats.thirdDownConversions,
    thirdDownAttempts: worker.awayStats.thirdDownAttempts,
    penalties: worker.awayStats.penalties,
    penaltyYards: worker.awayStats.penaltyYards,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await db.insert(teamGameStats).values([homeStatsWithFG as any, awayStatsWithFG as any]);
}

export async function updateTeamStats(
  teamId: string,
  seasonId: string,
  scoreFor: number,
  scoreAgainst: number,
  won: boolean,
  lost: boolean,
  tie: boolean
): Promise<void> {
  const db = getDatabase();
  if (!db) return;

  const statsResult = await db
    .select()
    .from(teamStats)
    .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, seasonId)))
    .limit(1);

  if (statsResult.length > 0) {
    const stats = statsResult[0];
    console.log(`[BackgroundSim] Updating stats for ${teamId}: ${stats.wins}-${stats.losses} → ${stats.wins + (won ? 1 : 0)}-${stats.losses + (lost ? 1 : 0)}`);
    await db
      .update(teamStats)
      .set({
        wins: stats.wins + (won ? 1 : 0),
        losses: stats.losses + (lost ? 1 : 0),
        ties: stats.ties + (tie ? 1 : 0),
        pointsFor: stats.pointsFor + scoreFor,
        pointsAgainst: stats.pointsAgainst + scoreAgainst,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, seasonId)));
  } else {
    console.warn(`[BackgroundSim] No stats found for team ${teamId} in season ${seasonId}`);
  }
}
