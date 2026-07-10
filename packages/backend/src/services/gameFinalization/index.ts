import { and, eq, sql } from 'drizzle-orm';

import type { FinalScore, FinalizeGameResult } from './types';

import { getDatabase } from '@/db/connection';
import { games, players, plays, teamStats } from '@/db/schema';
import { DrizzlePlayerStatsRepository } from '@/repositories/stats/DrizzlePlayerStatsRepository';
import { DrizzleTeamStatsRepository } from '@/repositories/stats/DrizzleTeamStatsRepository';
import { LiveGameStatsService } from '@/services/stats/LiveGameStatsService';

type Db = NonNullable<ReturnType<typeof getDatabase>>;

/**
 * Adds one game's result onto a team's season record (wins/losses/ties,
 * points for/against). Incremental so it can run as each game finishes.
 */
async function applyResultToRecord(
  db: Db,
  teamId: string,
  seasonId: string,
  pointsFor: number,
  pointsAgainst: number
): Promise<void> {
  const won = pointsFor > pointsAgainst;
  const lost = pointsFor < pointsAgainst;
  const tied = pointsFor === pointsAgainst;

  await db
    .insert(teamStats)
    .values({ teamId, seasonId })
    .onConflictDoNothing({ target: [teamStats.teamId, teamStats.seasonId] });

  await db
    .update(teamStats)
    .set({
      wins: sql`${teamStats.wins} + ${won ? 1 : 0}`,
      losses: sql`${teamStats.losses} + ${lost ? 1 : 0}`,
      ties: sql`${teamStats.ties} + ${tied ? 1 : 0}`,
      pointsFor: sql`${teamStats.pointsFor} + ${pointsFor}`,
      pointsAgainst: sql`${teamStats.pointsAgainst} + ${pointsAgainst}`,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, seasonId)));
}

/**
 * Finalizes a game played play-by-play (user live game or background worker).
 *
 * Single, idempotent completion path so every game — no matter how it was
 * simulated — ends up with the same bookkeeping:
 *  1. game row marked completed with the final score
 *  2. both teams' season records updated (standings stay fresh mid-week)
 *  3. player season stats aggregated from the game's plays (incremental,
 *     so totals accumulate week over week)
 *
 * Games already completed are skipped, which makes retries safe and prevents
 * double counting. The instant-sim path (MatchEngine) does NOT use this
 * function: it persists its own stats play by play.
 */
export async function finalizeGame(
  gameId: string,
  finalScore?: FinalScore
): Promise<FinalizeGameResult> {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  const gameRows = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
  const game = gameRows[0];
  if (!game) return { finalized: false, reason: 'not_found' };
  if (game.status === 'completed') return { finalized: false, reason: 'already_completed' };

  const homeScore = finalScore?.home ?? game.homeScore;
  const awayScore = finalScore?.away ?? game.awayScore;

  await db
    .update(games)
    .set({
      status: 'completed',
      homeScore,
      awayScore,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(games.id, gameId));

  await applyResultToRecord(db, game.homeTeamId, game.seasonId, homeScore, awayScore);
  await applyResultToRecord(db, game.awayTeamId, game.seasonId, awayScore, homeScore);

  const gamePlays = await db.select().from(plays).where(eq(plays.gameId, gameId));
  if (gamePlays.length > 0) {
    const [homePlayers, awayPlayers] = await Promise.all([
      db.select().from(players).where(eq(players.teamId, game.homeTeamId)),
      db.select().from(players).where(eq(players.teamId, game.awayTeamId)),
    ]);

    const statsService = new LiveGameStatsService(
      new DrizzlePlayerStatsRepository(db),
      new DrizzleTeamStatsRepository(db)
    );

    await statsService.calculatePlayerStatsFromPlays(
      gameId,
      gamePlays,
      homePlayers,
      awayPlayers,
      game.homeTeamId,
      game.awayTeamId,
      game.seasonId
    );
  }

  return { finalized: true };
}
