import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { LeagueSeatView, LeagueView } from '@endzone/shared/types/leagues';

import { isGroupId } from '../../domains/groups/isGroupId/isGroupId';
import { isGroupMember, selectMembers } from '../../repositories/groups/groupMemberRows';
import { selectGroupById } from '../../repositories/groups/groupRows';
import { selectLeagueByGroup } from '../../repositories/leagues/leagueRows';
import { selectSeats } from '../../repositories/leagues/leagueSeatRows';
import { selectChampion, selectLeagueWorld } from '../../repositories/leagues/leagueWorldRows';
import { readActiveCareer } from '../career/readActiveCareer';

// Null for an unknown id, a group with no league, a non-member and a removed member alike.
export async function loadLeaguePage(
  db: Database,
  input: { userId: string; groupId: string }
): Promise<LeagueView | null> {
  if (!isGroupId(input.groupId)) return null;
  if (!(await isGroupMember(db, input.groupId, input.userId))) return null;
  const [group, league] = await Promise.all([
    selectGroupById(db, input.groupId),
    selectLeagueByGroup(db, input.groupId),
  ]);
  if (group === null || league === null) return null;

  const [members, seats, clubRows, solo] = await Promise.all([
    selectMembers(db, group.id),
    selectSeats(db, league.id),
    db
      .select({ id: teams.id, name: teams.name, city: teams.city })
      .from(teams)
      .orderBy(teams.city, teams.name),
    readActiveCareer(db, input.userId),
  ]);
  const seatOf = new Map(seats.map((seat) => [seat.userId, seat]));
  const views: LeagueSeatView[] = members
    .filter((member) => !member.isAdmin || seatOf.has(member.userId))
    .map((member) => ({
      username: member.username,
      teamId: seatOf.get(member.userId)?.teamId ?? null,
      you: member.userId === input.userId,
      ready: null,
      outOfPlayoffs: false,
    }));
  const own = seatOf.get(input.userId);
  const world = league.status === 'complete' ? await selectLeagueWorld(db, league.id) : null;
  const champion = world === null ? null : await selectChampion(db, world.seasonId);

  return {
    leagueId: league.id,
    groupId: group.id,
    name: group.name,
    code: group.code,
    status: league.status,
    deadlineMinutes: league.deadlineMinutes,
    timeZone: league.timeZone,
    owner: group.ownerId === input.userId,
    seats: views,
    clubs: clubRows.map((club) => ({
      teamId: club.id,
      name: club.name === club.city ? club.city : `${club.city} ${club.name}`,
      heldBy: seats.find((seat) => seat.teamId === club.id)?.username ?? null,
    })),
    ownSeat: own === undefined ? null : { teamId: own.teamId, playing: own.playing },
    hasSoloCareer: solo !== null,
    champion: champion === null ? null : { teamId: champion },
  };
}
