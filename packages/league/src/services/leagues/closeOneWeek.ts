import type { Database } from '@endzone/database/types';
import type { CloseVia } from '@endzone/shared/types/leagues';

import { playHumanGames } from './playHumanGames';
import { readLeagueState } from './readLeagueState';
import type { ClosedWeek, LeagueCloseDeps } from './types';
import { humansWaiting, isOutOfPlayoffs } from '../../domains/leagues/humansWaiting/humansWaiting';
import { nextDeadline } from '../../domains/leagues/weekDeadline/weekDeadline';
import {
  claimClose,
  finishClose,
  planClose,
  selectUnfinishedClose,
} from '../../repositories/leagues/leagueCloseRows';
import { setWeekWindow, updateLeagueStatus } from '../../repositories/leagues/leagueRows';
import { selectLeagueWorld } from '../../repositories/leagues/leagueWorldRows';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';

type Input = { leagueId: string; via: CloseVia; now: Date; leaseSeconds: number };
type Outcome =
  | { status: 'closed'; close: ClosedWeek }
  | { status: 'already_closed' | 'in_progress' | 'not_running' | 'not_due' };

export async function closeOneWeek(
  db: Database,
  input: Input,
  deps: LeagueCloseDeps
): Promise<Outcome> {
  const state = await readLeagueState(db, input.leagueId);
  if (state === null || state.league.status !== 'running') return { status: 'not_running' };
  const { league, world, seats, season, finishes } = state;
  // A close that died after the season moved on is finished before anything else is closed.
  const unfinished = await selectUnfinishedClose(db, league.id);
  const week = unfinished?.week ?? season.currentWeek;

  const due =
    league.deadlineAt !== null && new Date(league.deadlineAt).getTime() <= input.now.getTime();
  const { waiting, seatCount } = humansWaiting(seats, season, finishes);
  if (unfinished === null && input.via === 'deadline' && !due) return { status: 'not_due' };
  if (unfinished === null && input.via === 'all_ready' && (seatCount === 0 || waiting.length > 0)) {
    return { status: 'not_due' };
  }

  const claim = await claimClose(db, {
    leagueId: league.id,
    week,
    via: input.via,
    now: input.now,
    leaseSeconds: input.leaseSeconds,
  });
  if (claim.status !== 'claimed') return claim;

  const humanTeamIds = seats.map((seat) => seat.teamId);
  // The first attempt records who was ready and who the AI plays for before it moves the season,
  // because a retry reads a season that is already past this week.
  const planned = claim.close.humans !== null;
  const waitingTeams = new Set(waiting.map((seat) => seat.teamId));
  const readyCount = seats.filter(
    (seat) =>
      seat.readyWeek === week ||
      isOutOfPlayoffs(
        season.status,
        finishes[seat.teamId]?.playoffSeed ?? null,
        finishes[seat.teamId]?.playoffFinish ?? null
      )
  ).length;
  const unplayedTeams = (
    await playHumanGames(db, { seasonId: world.seasonId, week, humanTeamIds }, deps)
  ).unplayed;
  const plan = planned
    ? {
        humans: claim.close.humans!,
        humansReady: claim.close.humansReady ?? 0,
        aiTeamIds: claim.close.aiTeamIds,
      }
    : {
        humans: seats.length,
        humansReady: readyCount,
        aiTeamIds: unplayedTeams.filter((teamId) => waitingTeams.has(teamId)),
      };
  if (!planned) await planClose(db, claim.close.id, plan);

  const current = await selectLeagueWorld(db, league.id);
  if (current !== null && current.status !== 'completed' && current.currentWeek === week) {
    await advanceSeasonWeek(db, {
      seasonId: world.seasonId,
      week,
      weekPlayer: deps.weekPlayer,
      playRemaining: true,
    });
  }

  const after = await selectLeagueWorld(db, league.id);
  const completed = after?.status === 'completed';
  await db.transaction(async (tx) => {
    await finishClose(tx, claim.close.id, input.now);
    if (completed) {
      await updateLeagueStatus(tx, league.id, {
        status: 'complete',
        completedAt: input.now.toISOString(),
      });
      await setWeekWindow(tx, league.id, { weekOpenedAt: league.weekOpenedAt, deadlineAt: null });
      return;
    }
    const deadline = nextDeadline({
      openedAt: input.now,
      minutesOfDay: league.deadlineMinutes,
      timeZone: league.timeZone,
    });
    await setWeekWindow(tx, league.id, {
      weekOpenedAt: input.now.toISOString(),
      deadlineAt: deadline.toISOString(),
    });
  });
  return {
    status: 'closed',
    close: {
      week,
      nextWeek: after?.currentWeek ?? week + 1,
      via: input.via,
      humans: plan.humans,
      humansReady: plan.humansReady,
      aiTeamIds: plan.aiTeamIds,
      completed,
    },
  };
}
