import { games, seasons } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';
import { eq } from 'drizzle-orm';

import { closeWeekCareerSteps } from './closeWeekCareerSteps';
import { closeWeekLeagueSteps } from './closeWeekLeagueSteps';
import { assertWeekGamesFinished } from './countWeekGames';
import { playScheduledGames } from './playScheduledGames';
import { readWorldKind } from './readWorldKind';
import { recalculateSeasonStats } from './recalculateSeasonStats';
import { resolveCurrentSeasonId } from './resolveCurrentSeasonId';
import { SeasonManagementService } from './seasonManagementService';
import { advanceSeasonStage } from './stages/advanceSeasonStage';
import type { AdvanceSeasonWeekRequest } from './types';
import { ConflictError, NotFoundError } from '../../errors/apiError';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';
import { revealWeekToEnd } from '../backgroundGameSimulation/revealWeekGames/revealWeekToEnd';
import { readyForWeekOne } from '../draft/readyForWeekOne';
import { finalizeGame } from '../gameFinalization/gameFinalization';
import { completeEmployedOffer } from '../job/employedOffer/completeEmployedOffer';
import { generateWeekNews } from '../news/generateWeekNews';

export async function advanceSeasonWeek(db: Database, request: AdvanceSeasonWeekRequest) {
  const targetSeasonId = await resolveCurrentSeasonId(db, request.seasonId);
  if (targetSeasonId === null) {
    throw NotFoundError('No season found');
  }

  const [seasonRow] = await db
    .select()
    .from(seasons)
    .where(eq(seasons.id, targetSeasonId))
    .limit(1);
  if (!seasonRow) {
    throw NotFoundError('Season not found');
  }
  if (seasonRow.status === 'completed') {
    throw ConflictError('Season is complete: start the next one.');
  }
  await readyForWeekOne(db, targetSeasonId);
  // The stored week goes stale when the background games finish a week, so a caller that names
  // the week it closes is trusted instead, and sending it twice cannot advance two weeks.
  const storedWeek = seasonRow.currentWeek;
  const currentWeek = request.week ?? (storedWeek !== null && storedWeek > 0 ? storedWeek : 1);

  const world =
    seasonRow.careerId === null
      ? { league: false as const }
      : await readWorldKind(db, seasonRow.careerId);
  const playoffWeek = roundOfWeek(seasonRow.totalWeeks, currentWeek) !== null;
  if (request.weekPlayer && (playoffWeek || request.playRemaining === true)) {
    await playScheduledGames(db, {
      seasonId: targetSeasonId,
      careerId: seasonRow.careerId,
      week: currentWeek,
      league: world.league,
      weekPlayer: request.weekPlayer,
    });
  }
  await db.transaction((tx) =>
    revealWeekToEnd(tx, { seasonId: targetSeasonId, week: currentWeek })
  );

  await assertWeekGamesFinished(db, targetSeasonId, currentWeek, request.week !== undefined);

  return db.transaction(async (tx) => {
    // Two advances of the same week must not both start the next stage.
    const [season] = await tx
      .select()
      .from(seasons)
      .where(eq(seasons.id, targetSeasonId))
      .for('update');
    if (!season) throw NotFoundError('Season not found');
    if (season.status === 'completed') {
      throw ConflictError('Season is complete: start the next one.');
    }
    // A late request for a week closed before the last one would move the season back.
    if (season.currentWeek !== null && currentWeek < season.currentWeek - 1) {
      throw ConflictError(`Week ${currentWeek} is already closed.`);
    }

    // Recalculate season stats to ensure everything is up-to-date before advancing
    // This catches any stats that weren't updated during background simulation
    await recalculateSeasonStats(targetSeasonId, tx);

    const seasonManagementService = new SeasonManagementService(
      new DrizzleGameRepository(tx),
      new DrizzleTeamRepository(tx),
      new DrizzleSeasonRepository(tx)
    );

    const advanced = await seasonManagementService.advanceWeek(
      targetSeasonId,
      currentWeek,
      async (toComplete) => {
        for (const game of toComplete) {
          await tx
            .update(games)
            .set({ quarter: 4, timeRemaining: '00:00', updatedAt: new Date().toISOString() })
            .where(eq(games.id, game.id));

          // finalizeGame marks the game completed, updates both teams' season
          // records and aggregates player stats from the saved plays. Idempotent,
          // so games the workers already finalized are skipped automatically.
          await finalizeGame(game.id, undefined, tx);
        }
      }
    );
    // The news reads the week's plays and standings: after every game is final, before a career's
    // other games lose their plays and before the playoffs take the regular season's place.
    await generateWeekNews(tx, targetSeasonId, currentWeek);
    const steps =
      world.league && seasonRow.careerId !== null
        ? await closeWeekLeagueSteps(tx, {
            seasonId: targetSeasonId,
            careerId: seasonRow.careerId,
            week: currentWeek,
            humanTeamIds: world.humanTeamIds,
          })
        : await closeWeekCareerSteps(tx, {
            seasonId: targetSeasonId,
            careerId: seasonRow.careerId,
            week: currentWeek,
          });
    const transition = await advanceSeasonStage(tx, season, currentWeek);
    const offerExpired = world.league ? null : await completeEmployedOffer(tx, season, transition);
    const [after] = await tx.select().from(seasons).where(eq(seasons.id, targetSeasonId));
    return {
      ...advanced,
      status: after?.status ?? season.status,
      transition,
      dismissal: steps.dismissal,
      pressExpired: steps.pressExpired,
      blackMonday: steps.blackMonday,
      offerExpired,
    };
  });
}
