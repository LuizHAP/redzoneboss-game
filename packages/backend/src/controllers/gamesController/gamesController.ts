import { games, stadiums, plays } from '@endzone/database/schema/schema';
import { DrizzleGameRepository } from '@endzone/league/repositories/game/drizzleGameRepository';
import { DrizzleTeamRepository } from '@endzone/league/repositories/team/drizzleTeamRepository';
import { loadGameBoxScore } from '@endzone/league/services/gameBoxScore/loadGameBoxScore';
import { eq } from 'drizzle-orm';
import type { Request, Response } from 'express';

import { getDatabase, initDatabase } from '@/db/connection';
import { NotFoundError } from '@/middleware/errorHandler';

/**
 * Get game by ID
 * @route GET /api/games/:gameId
 */
export async function getGameById(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { gameId } = req.params;

  if (!gameId) {
    throw new Error('Game ID is required');
  }

  // Use repository to get the game
  const gameRepo = new DrizzleGameRepository(db);
  const game = await gameRepo.findById(gameId);

  if (!game) {
    throw NotFoundError(`Game with ID '${gameId}' not found`);
  }

  res.json({
    success: true,
    data: game,
  });
}

/**
 * Get game with enhanced details (teams, stadium, etc.)
 * @route GET /api/games/:gameId/details
 */
export async function getGameDetails(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { gameId } = req.params;

  if (!gameId) {
    throw new Error('Game ID is required');
  }

  // Use repositories to get game and team data
  const gameRepo = new DrizzleGameRepository(db);
  const teamRepo = new DrizzleTeamRepository(db);

  const game = await gameRepo.findById(gameId);

  if (!game) {
    throw NotFoundError(`Game with ID '${gameId}' not found`);
  }

  // Get team details using repository (stadium still uses direct DB access)
  const [homeTeam, awayTeam, stadium, boxScore] = await Promise.all([
    teamRepo.findById(game.homeTeamId),
    teamRepo.findById(game.awayTeamId),
    db
      .select({
        id: stadiums.id,
        name: stadiums.name,
        city: stadiums.city,
      })
      .from(stadiums)
      .where(eq(stadiums.id, game.stadiumId ?? ''))
      .limit(1),
    loadGameBoxScore(db, game),
  ]);

  res.json({
    success: true,
    data: {
      ...game,
      homeTeam: homeTeam || null,
      awayTeam: awayTeam || null,
      stadium: stadium[0] || null,
      boxScore,
    },
  });
}

/**
 * Get play-by-play for a game
 * @route GET /api/games/:gameId/plays
 */
export async function getGamePlays(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { gameId } = req.params;

  if (!gameId) {
    throw new Error('Game ID is required');
  }

  // Verify game exists
  const gameResult = await db.select().from(games).where(eq(games.id, gameId)).limit(1);

  if (gameResult.length === 0) {
    throw NotFoundError(`Game with ID '${gameId}' not found`);
  }

  // Get all plays for the game, ordered by quarter and time
  const gamePlays = await db
    .select({
      id: plays.id,
      quarter: plays.quarter,
      time: plays.time,
      down: plays.down,
      distance: plays.distance,
      yardLine: plays.yardLine,
      playType: plays.playType,
      result: plays.result,
      yardsGained: plays.yardsGained,
      playerId: plays.playerId,
      secondaryPlayerId: plays.secondaryPlayerId,
      description: plays.description,
      teamId: plays.teamId,
      isScoring: plays.isScoring,
    })
    .from(plays)
    .where(eq(plays.gameId, gameId))
    // Plays are saved in game order; the clock text ("9:59" < "14:37") cannot sort them
    .orderBy(plays.sequence);

  res.json({
    success: true,
    data: {
      gameId,
      plays: gamePlays,
      totalPlays: gamePlays.length,
    },
  });
}
