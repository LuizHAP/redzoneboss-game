import type { Database } from '@endzone/database/types';

import type { TakeClubInput, TakeClubResult } from './types';
import { lockGroupAccount } from '../../repositories/groups/lockGroupAccount';
import { selectLeagueByGroup } from '../../repositories/leagues/leagueRows';
import {
  clubExists,
  countSeats,
  insertSeat,
  selectSeatOf,
} from '../../repositories/leagues/leagueSeatRows';
import { lockGroupOfMember } from '../groups/lockGroupOfMember';

export async function takeClub(db: Database, input: TakeClubInput): Promise<TakeClubResult> {
  return db.transaction(async (tx) => {
    await lockGroupAccount(tx, input.userId);
    const group = await lockGroupOfMember(tx, input.groupId, input.userId);
    if (group === null) return { status: 'refused', reason: 'not_found' };
    const league = await selectLeagueByGroup(tx, group.id);
    if (league === null) return { status: 'refused', reason: 'not_found' };
    if (input.admin) return { status: 'refused', reason: 'admin_account' };
    if (!input.usernameChosen) return { status: 'refused', reason: 'username_not_chosen' };
    if (league.status === 'complete') return { status: 'refused', reason: 'already_started' };
    if (!(await clubExists(tx, input.teamId))) return { status: 'refused', reason: 'unknown_club' };
    if ((await selectSeatOf(tx, input.userId)) !== null) {
      return { status: 'refused', reason: 'already_seated' };
    }

    const seat = await insertSeat(tx, {
      leagueId: league.id,
      userId: input.userId,
      teamId: input.teamId,
    });
    if (seat === null) return { status: 'refused', reason: 'club_taken' };
    return {
      status: 'taken',
      humans: await countSeats(tx, league.id),
      afterStart: league.status === 'running',
      groupId: group.id,
    };
  });
}
