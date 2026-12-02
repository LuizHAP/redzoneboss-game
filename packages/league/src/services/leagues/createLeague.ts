import type { Database } from '@endzone/database/types';
import { isTimeZone } from '@endzone/shared/utils/deadlineTime';

import type { CreateLeagueInput, CreateLeagueResult } from './types';
import { BadRequestError } from '../../errors/apiError';
import { selectLeagueGroupIdOf } from '../../repositories/groups/groupMemberRows';
import { lockGroupAccount } from '../../repositories/groups/lockGroupAccount';
import { insertLeague } from '../../repositories/leagues/leagueRows';
import { clubExists, insertSeat } from '../../repositories/leagues/leagueSeatRows';
import { createGroupIn } from '../groups/createGroupIn';
import type { GroupCodeDeps } from '../groups/types';

export async function createLeague(
  db: Database,
  input: CreateLeagueInput,
  deps: GroupCodeDeps = {}
): Promise<CreateLeagueResult> {
  if (input.deadlineMinutes < 0 || input.deadlineMinutes > 1439) {
    throw BadRequestError('The deadline must be a time of day');
  }
  if (!isTimeZone(input.timeZone)) throw BadRequestError('The time zone is not valid');
  if (input.admin) return { status: 'refused', reason: 'admin_account' };
  if (!input.usernameChosen) return { status: 'refused', reason: 'username_not_chosen' };

  return db.transaction(async (tx) => {
    if (!(await clubExists(tx, input.teamId))) return { status: 'refused', reason: 'unknown_club' };
    await lockGroupAccount(tx, input.userId);
    if ((await selectLeagueGroupIdOf(tx, input.userId)) !== null) {
      return { status: 'refused', reason: 'already_in_league' };
    }
    const created = await createGroupIn(tx, { userId: input.userId, name: input.name }, deps);
    if (created.status === 'refused') return created;

    const league = await insertLeague(tx, {
      groupId: created.group.id,
      deadlineMinutes: input.deadlineMinutes,
      timeZone: input.timeZone,
    });
    const seat = await insertSeat(tx, {
      leagueId: league.id,
      userId: input.userId,
      teamId: input.teamId,
    });
    if (seat === null) throw new Error('The owner could not take the club of a new league');
    return { status: 'created', group: created.group, leagueId: league.id };
  });
}
