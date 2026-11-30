import { games, seasons } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';
import { and, eq, ne } from 'drizzle-orm';

import { careerGameScheduled } from './careerGameScheduled';
import { decideRoundGames } from './decideRoundGames/decideRoundGames';
import { recalculateSeasonStats } from './recalculateSeasonStats';
import { removeOtherGamesPlays } from './removeOtherGamesPlays';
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
import { closeWeekInjuries } from '../injury/closeWeekInjuries';
import { completeEmployedOffer } from '../job/employedOffer/completeEmployedOffer';
import { closeCoachingWeek } from '../job/leagueCoaches/closeCoachingWeek';
import { recordWeekJob } from '../job/recordWeekJob';
import { runWeekMarket } from '../market/runWeekMarket';
import { generateWeekNews } from '../news/generateWeekNews';
import { recordWeekPress } from '../press/recordWeekPress';
import { recordWeekPoints } from '../ranking/recordWeekPoints';
import { runWeekTrades } from '../trade/runWeekTrades';

async function countWeekGames(db: Database, seasonId: string, week: number, unfinished: boolean) {
  const rows = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        unfinished ? ne(games.status, 'completed') : eq(games.status, 'in_progress')
      )
    );
  return rows.length;
}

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

  // A playoff game is played once, by the same seeded player whichever way the round is finished.
  if (request.weekPlayer && roundOfWeek(seasonRow.totalWeeks, currentWeek) !== null) {
    // The player's own playoff game is theirs to play, never decided in the background.
    if (
      seasonRow.careerId !== null &&
      (await careerGameScheduled(db, seasonRow.careerId, targetSeasonId, currentWeek))
    ) {
      throw ConflictError(`Your team has not played its game of week ${currentWeek} yet.`);
    }
    await decideRoundGames(db, { seasonId: targetSeasonId, week: currentWeek }, request.weekPlayer);
  }
  await db.transaction((tx) =>
    revealWeekToEnd(tx, { seasonId: targetSeasonId, week: currentWeek })
  );

  if (request.week !== undefined) {
    const unfinished = await countWeekGames(db, targetSeasonId, currentWeek, true);
    if (unfinished > 0) {
      throw ConflictError(
        `Cannot advance past week ${currentWeek}: ${unfinished} game(s) of that week are not completed.`
      );
    }
  }

  // [GR-WEEK-1] You cannot advance to the next week while any game of the
  // current week is still being simulated. The user's live game and the
  // background sims must all FINISH first — if a background game will end a few
  // seconds later, advancing is blocked (409) rather than force-completing it at
  // a mid-game score. The client should retry once the games report completed.
  const inProgress = await countWeekGames(db, targetSeasonId, currentWeek, false);
  if (inProgress > 0) {
    throw ConflictError(
      `Cannot advance to the next week: ${inProgress} game(s) in week ${currentWeek} are still in progress. Wait for all games to finish.`
    );
  }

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
    if (seasonRow.careerId !== null) await closeWeekInjuries(tx, seasonRow.careerId, currentWeek);
    // The career team's game is final here: its coach's trust moves once, and a dismissal is decided.
    const job = await recordWeekJob(tx, targetSeasonId, currentWeek);
    const press = await recordWeekPress(tx, job);
    const blackMonday = await closeCoachingWeek(tx, targetSeasonId, currentWeek, job);
    await recordWeekPoints(tx, targetSeasonId, currentWeek);
    await runWeekMarket(tx, targetSeasonId, currentWeek);
    await runWeekTrades(tx, targetSeasonId, currentWeek);
    // Only after every game of the week is finalized: their stats come from these plays.
    if (seasonRow.careerId !== null) {
      await removeOtherGamesPlays(tx, seasonRow.careerId, targetSeasonId, currentWeek);
    }
    const transition = await advanceSeasonStage(tx, season, currentWeek);
    const offerExpired = await completeEmployedOffer(tx, season, transition);
    const [after] = await tx.select().from(seasons).where(eq(seasons.id, targetSeasonId));
    return {
      ...advanced,
      status: after?.status ?? season.status,
      transition,
      dismissal: job.dismissal,
      pressExpired: press.expired,
      blackMonday,
      offerExpired,
    };
  });
}
