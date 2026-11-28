import type { Game } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

import { careerPosition, teamGameOfWeek } from './careerPosition';
import type { BackgroundGameSimulationFacade } from '../../backgroundGameSimulation/backgroundGameSimulationFacade';
import { decideWeekGames } from '../../backgroundGameSimulation/decideWeekGames/decideWeekGames';
import { saveDecidedPlays } from '../../backgroundGameSimulation/decideWeekGames/saveDecidedPlays';
import { autoCompleteDraft } from '../../draft/autoCompleteDraft';
import { readyForWeekOne } from '../../draft/readyForWeekOne';
import { runOffseason } from '../../offseason/runOffseason';
import { advanceSeasonWeek } from '../../season/advanceSeasonWeek';
import type { FastForwardStep, TeamWeek } from '../types';

// A seeded team that has not lost yet has no game only on its Wild Card bye.
async function stillInPlayoffs(db: Database, seasonId: string, teamId: string): Promise<boolean> {
  const [row] = await db
    .select({ seed: teamStats.playoffSeed, finish: teamStats.playoffFinish })
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, teamId)));
  return row?.seed != null && row.finish === null;
}

async function teamWeekOf(
  db: Database,
  game: Game | undefined,
  before: { seasonId: string; teamId: string; stage: string }
): Promise<TeamWeek> {
  const { teamId } = before;
  if (game === undefined) {
    if (before.stage === 'regular') return { kind: 'bye' };
    return (await stillInPlayoffs(db, before.seasonId, teamId)) ? { kind: 'bye' } : { kind: 'out' };
  }
  const home = game.homeTeamId === teamId;
  return {
    kind: 'played',
    gameId: game.id,
    teamScore: (home ? game.homeScore : game.awayScore) ?? 0,
    opponentScore: (home ? game.awayScore : game.homeScore) ?? 0,
    opponentId: home ? game.awayTeamId : game.homeTeamId,
  };
}

export interface FastForwardWeekOptions {
  /** Plays out the kicked-off team game; 'pending' leaves the week open for the next call */
  playTeamGame?: (game: Game) => Promise<'played' | 'pending'>;
}

/**
 * Plays one step of a career through what a player reaches: the team's game kicked off and played
 * out (the week's other games are decided with it), the week advanced, or the offseason.
 */
export async function fastForwardWeek(
  db: Database,
  careerId: string,
  facade: BackgroundGameSimulationFacade,
  options: FastForwardWeekOptions = {}
): Promise<FastForwardStep> {
  const started = performance.now();
  const before = await careerPosition(db, careerId);

  if (before.stage === 'completed') {
    await db.transaction(async (tx) => {
      const next = await runOffseason(tx, careerId, before.seasonId, {
        coachRenewals: 'automatic',
      });
      await autoCompleteDraft(tx, careerId, next.seasonId);
    });
    const position = await careerPosition(db, careerId);
    const ms = Math.round(performance.now() - started);
    return { closed: { kind: 'offseason' }, position, ms, dismissal: null };
  }

  if (before.stage === 'regular' && before.week <= 1) {
    await db.transaction((tx) => autoCompleteDraft(tx, careerId, before.seasonId));
    await readyForWeekOne(db, before.seasonId);
  }

  const week = before.week;
  const game = await teamGameOfWeek(db, before.seasonId, before.teamId, week);
  if (game?.status === 'scheduled') {
    await facade.executeLiveOpeningKickoff(game.id, 'away');
  }
  if (game !== undefined && game.status !== 'completed') {
    if (options.playTeamGame === undefined) {
      await facade.finishLiveGame(game.id);
    } else if ((await options.playTeamGame(game)) === 'pending') {
      const position = await careerPosition(db, careerId);
      const ms = Math.round(performance.now() - started);
      return { closed: { kind: 'pending', week }, position, ms, dismissal: null };
    }
  }
  if (game === undefined && before.stage === 'regular') {
    // A bye week has no kickoff to decide the other games, so they are decided here.
    const decided = await decideWeekGames(
      db,
      { seasonId: before.seasonId, week },
      facade.weekGamePlayer
    );
    await db.transaction((tx) => saveDecidedPlays(tx, decided));
  }
  const advanced = await advanceSeasonWeek(db, {
    seasonId: before.seasonId,
    week,
    weekPlayer: facade.weekGamePlayer,
  });

  const played = await teamGameOfWeek(db, before.seasonId, before.teamId, week);
  const position = await careerPosition(db, careerId);
  return {
    closed: { kind: 'week', week, team: await teamWeekOf(db, played, before) },
    position,
    ms: Math.round(performance.now() - started),
    dismissal: advanced.dismissal?.reason ?? null,
  };
}
