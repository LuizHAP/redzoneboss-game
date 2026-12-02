import type { Database } from '@endzone/database/types';
import { LEAGUE_MIN_HUMANS } from '@endzone/shared/constants/leagues';

import { startLeagueWorld } from './startLeagueWorld';
import type { StartLeagueResult } from './types';
import { nextDeadline } from '../../domains/leagues/weekDeadline/weekDeadline';
import { lockGroupAccount } from '../../repositories/groups/lockGroupAccount';
import {
  selectLeagueByGroup,
  setWeekWindow,
  updateLeagueStatus,
} from '../../repositories/leagues/leagueRows';
import { selectSeats } from '../../repositories/leagues/leagueSeatRows';
import { lockGroupOfMember } from '../groups/lockGroupOfMember';

export async function startLeague(
  db: Database,
  input: { ownerId: string; groupId: string },
  now: Date = new Date()
): Promise<StartLeagueResult> {
  return db.transaction(async (tx) => {
    await lockGroupAccount(tx, input.ownerId);
    const group = await lockGroupOfMember(tx, input.groupId, input.ownerId);
    const league = group === null ? null : await selectLeagueByGroup(tx, group.id);
    if (group === null || league === null) return { status: 'refused', reason: 'not_found' };
    if (group.ownerId !== input.ownerId) return { status: 'refused', reason: 'not_owner' };
    if (league.status !== 'lobby') return { status: 'refused', reason: 'already_started' };

    const seats = await selectSeats(tx, league.id);
    if (seats.length < LEAGUE_MIN_HUMANS) {
      return { status: 'refused', reason: 'not_enough_humans' };
    }
    const own = seats.find((seat) => seat.userId === input.ownerId) ?? seats[0]!;
    await startLeagueWorld(tx, { leagueId: league.id, teamId: own.teamId });

    const deadline = nextDeadline({
      openedAt: now,
      minutesOfDay: league.deadlineMinutes,
      timeZone: league.timeZone,
    });
    await updateLeagueStatus(tx, league.id, { status: 'running', startedAt: now.toISOString() });
    await setWeekWindow(tx, league.id, {
      weekOpenedAt: now.toISOString(),
      deadlineAt: deadline.toISOString(),
    });
    return {
      status: 'started',
      humans: seats.length,
      deadlineAt: deadline.toISOString(),
      groupId: group.id,
    };
  });
}
