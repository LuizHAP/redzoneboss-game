import { eq, asc } from 'drizzle-orm';
import type { Request, Response } from 'express';

import { getDatabase, initDatabase } from '@/db/connection';
import { games, teams, stadiums, plays } from '@/db/schema';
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

  // Get the game
  const gameResult = await db.select().from(games).where(eq(games.id, gameId)).limit(1);

  if (gameResult.length === 0) {
    throw NotFoundError(`Game with ID '${gameId}' not found`);
  }

  res.json({
    success: true,
    data: gameResult[0],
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

  // Get the game
  const gameResult = await db.select().from(games).where(eq(games.id, gameId)).limit(1);

  if (gameResult.length === 0) {
    throw NotFoundError(`Game with ID '${gameId}' not found`);
  }

  const game = gameResult[0];
  if (!game) {
    throw NotFoundError(`Game with ID '${gameId}' not found`);
  }

  // Get team and stadium details
  const [homeTeam, awayTeam, stadium] = await Promise.all([
    db
      .select({
        id: teams.id,
        name: teams.name,
        city: teams.city,
        abbreviation: teams.abbreviation,
        conference: teams.conference,
        division: teams.division,
        primaryColor: teams.primaryColor,
        secondaryColor: teams.secondaryColor,
        logoUrl: teams.logoUrl,
      })
      .from(teams)
      .where(eq(teams.id, game.homeTeamId))
      .limit(1),
    db
      .select({
        id: teams.id,
        name: teams.name,
        city: teams.city,
        abbreviation: teams.abbreviation,
        conference: teams.conference,
        division: teams.division,
        primaryColor: teams.primaryColor,
        secondaryColor: teams.secondaryColor,
        logoUrl: teams.logoUrl,
      })
      .from(teams)
      .where(eq(teams.id, game.awayTeamId))
      .limit(1),
    db
      .select({
        id: stadiums.id,
        name: stadiums.name,
        city: stadiums.city,
      })
      .from(stadiums)
      .where(eq(stadiums.id, game.stadiumId ?? ''))
      .limit(1),
  ]);

  res.json({
    success: true,
    data: {
      ...game,
      homeTeam: homeTeam[0] || null,
      awayTeam: awayTeam[0] || null,
      stadium: stadium[0] || null,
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
    .orderBy(asc(plays.quarter), asc(plays.time));

  res.json({
    success: true,
    data: {
      gameId,
      plays: gamePlays,
      totalPlays: gamePlays.length,
    },
  });
}
