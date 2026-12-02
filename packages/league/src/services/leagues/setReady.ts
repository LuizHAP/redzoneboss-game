import type { Database } from '@endzone/database/types';

import { closeLeagueIfAllReady } from './closeLeagueIfAllReady';
import { readHumanGames } from './playHumanGames';
import { readLeagueState } from './readLeagueState';
import type { LeagueCloseDeps, SetReadyResult } from './types';
import { isGroupId } from '../../domains/groups/isGroupId/isGroupId';
import { isGroupMember } from '../../repositories/groups/groupMemberRows';
import { selectLeagueByGroup } from '../../repositories/leagues/leagueRows';
import { selectSeatOf, setReadyWeek } from '../../repositories/leagues/leagueSeatRows';

type Input = {
  userId: string;
  groupId: string;
  week: number;
  ready: boolean;
  confirmPlay: boolean;
};

export async function setReady(
  db: Database,
  input: Input,
  deps: LeagueCloseDeps
): Promise<SetReadyResult> {
  if (!isGroupId(input.groupId) || !(await isGroupMember(db, input.groupId, input.userId))) {
    return { status: 'refused', reason: 'not_found' };
  }
  const league = await selectLeagueByGroup(db, input.groupId);
  if (league === null) return { status: 'refused', reason: 'not_found' };
  const seat = await selectSeatOf(db, input.userId);
  if (seat === null || seat.leagueId !== league.id) {
    return { status: 'refused', reason: 'not_seated' };
  }
  const state = await readLeagueState(db, league.id);
  if (state === null || league.status !== 'running' || state.season.currentWeek !== input.week) {
    return { status: 'refused', reason: 'week_closed' };
  }
  const mark = (week: number | null) =>
    db.transaction((tx) => setReadyWeek(tx, { leagueId: league.id, userId: input.userId }, week));
  if (!input.ready) {
    await mark(null);
    return { status: 'set', ready: false, gamePlayed: false, groupId: input.groupId, closed: null };
  }

  const humanTeamIds = state.seats.map((entry) => entry.teamId);
  const games = await readHumanGames(db, {
    seasonId: state.world.seasonId,
    week: input.week,
    humanTeamIds,
  });
  const own = games.find((game) => game.teamId === seat.teamId);
  const gamePlayed = own === undefined || own.status === 'completed';
  if (!gamePlayed) {
    const againstHuman = games.filter((game) => game.gameId === own.gameId).length > 1;
    if (!input.confirmPlay) return { status: 'needs_confirmation', againstHuman };
    if (own.status === 'in_progress' && own.live) await deps.finishLiveGame(own.gameId);
    else await deps.simulateQuick(own.gameId);
    const fresh = await readLeagueState(db, league.id);
    if (fresh === null || fresh.season.currentWeek !== input.week) {
      return { status: 'refused', reason: 'week_closed' };
    }
  }
  await mark(input.week);
  const closed = await closeLeagueIfAllReady(db, { leagueId: league.id }, deps);
  return {
    status: 'set',
    ready: true,
    gamePlayed,
    groupId: input.groupId,
    closed: closed.status === 'closed' ? closed : null,
  };
}
