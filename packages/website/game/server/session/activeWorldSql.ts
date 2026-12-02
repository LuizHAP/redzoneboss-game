import 'server-only';

import { careers } from '@endzone/database/schema/careers';
import { leagueSeats, leagues } from '@endzone/database/schema/leagues';
import { users } from '@endzone/database/schema/users';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

export const playingSeat = alias(leagueSeats, 'playing_seat');
export const worldLeague = alias(leagues, 'world_league');
export const worldCareer = alias(careers, 'world_career');
export const soloCareer = alias(careers, 'solo_career');

export const seatOn = and(eq(playingSeat.userId, users.id), eq(playingSeat.playing, true));
export const leagueOn = and(
  eq(worldLeague.id, playingSeat.leagueId),
  inArray(worldLeague.status, ['running', 'complete'])
);
export const worldCareerOn = eq(worldCareer.leagueId, worldLeague.id);
export const soloCareerOn = and(eq(soloCareer.userId, users.id), eq(soloCareer.status, 'active'));

export const effectiveCareerId = sql<string | null>`coalesce(${worldCareer.id}, ${soloCareer.id})`;
export const effectiveTeamId = sql<
  string | null
>`case when ${worldCareer.id} is not null then ${playingSeat.teamId} else ${soloCareer.teamId} end`;

export const activeWorldColumns = {
  careerId: effectiveCareerId,
  teamId: effectiveTeamId,
  fastForward: sql`case when ${worldCareer.id} is null then ${soloCareer.fastForward} end`,
  dismissed: sql<boolean>`${worldCareer.id} is null and exists (select 1 from career_dismissals d where d.career_id = ${soloCareer.id} and d.resolved_at is null)`,
  leagueId: worldLeague.id,
  leagueGroupId: worldLeague.groupId,
  leagueDeadlineAt: worldLeague.deadlineAt,
};
