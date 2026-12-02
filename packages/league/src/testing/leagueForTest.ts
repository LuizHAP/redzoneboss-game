import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { groupForTest } from './groupForTest';
import { weekPlayerForTest } from './weekPlayerForTest';
import { nextDeadline } from '../domains/leagues/weekDeadline/weekDeadline';
import { simulateGameQuick } from '../services/instantGame/simulateInstantGame';
import { startLeagueWorld } from '../services/leagues/startLeagueWorld';
import type { LeagueCloseDeps } from '../services/leagues/types';

interface LeagueArrangement {
  ownerId: string;
  name?: string;
  code?: string;
  memberIds?: string[];
  seats?: { userId: string; teamId: string }[];
  timeZone?: string;
  deadlineMinutes?: number;
}

export async function leagueForTest(
  db: Database,
  {
    ownerId,
    name,
    code,
    memberIds = [],
    seats = [],
    timeZone = 'UTC',
    deadlineMinutes = 1260,
  }: LeagueArrangement
): Promise<{ groupId: string; leagueId: string; code: string }> {
  const seated = seats.map((seat) => seat.userId).filter((id) => id !== ownerId);
  const members = [...new Set([...memberIds, ...seated])];
  const group = await groupForTest(db, {
    ownerId,
    memberIds: members,
    ...(name === undefined ? {} : { name }),
    ...(code === undefined ? {} : { code }),
  });
  const leagueId = uuidv4();
  await db.execute(
    sql`insert into leagues (id, group_id, time_zone, deadline_minutes)
        values (${leagueId}, ${group.id}, ${timeZone}, ${deadlineMinutes})`
  );
  for (const seat of seats) {
    await db.execute(
      sql`insert into league_seats (league_id, user_id, team_id)
          values (${leagueId}, ${seat.userId}, ${seat.teamId})`
    );
  }
  return { groupId: group.id, leagueId, code: group.code };
}

export async function startedLeagueForTest(
  db: Database,
  arrangement: LeagueArrangement & { seats: { userId: string; teamId: string }[]; now?: Date }
): Promise<{
  groupId: string;
  leagueId: string;
  code: string;
  careerId: string;
  seasonId: string;
}> {
  const league = await leagueForTest(db, arrangement);
  const now = arrangement.now ?? new Date();
  const { careerId, seasonId } = await db.transaction((tx) =>
    startLeagueWorld(tx, { leagueId: league.leagueId, teamId: arrangement.seats[0]!.teamId })
  );
  const deadline = nextDeadline({
    openedAt: now,
    minutesOfDay: arrangement.deadlineMinutes ?? 1260,
    timeZone: arrangement.timeZone ?? 'UTC',
  });
  await db.execute(
    sql`update leagues set status = 'running', started_at = ${now.toISOString()},
        week_opened_at = ${now.toISOString()}, deadline_at = ${deadline.toISOString()}
        where id = ${league.leagueId}`
  );
  return { ...league, careerId, seasonId };
}

export async function playHumanGameForTest(
  db: Database,
  gameId: string,
  score: { home: number; away: number } = { home: 24, away: 17 }
): Promise<void> {
  await db.execute(
    sql`update games set status = 'completed', home_score = ${score.home}, away_score = ${score.away}
        where id = ${gameId}`
  );
}

export function leagueDepsForTest(db: Database): LeagueCloseDeps {
  return {
    weekPlayer: weekPlayerForTest(db),
    finishLiveGame: async (gameId) => {
      await playHumanGameForTest(db, gameId);
      await db.execute(sql`delete from live_games where game_id = ${gameId}`);
    },
    simulateQuick: async (gameId) => {
      await simulateGameQuick(db, gameId);
    },
  };
}

// Weeks 1 to `through` are over, so closing them takes no simulation.
export async function completeWeeksForTest(
  db: Database,
  seasonId: string,
  through = 16
): Promise<void> {
  await db.execute(
    sql`update games set status = 'completed', home_score = 24, away_score = 17
        where season_id = ${seasonId} and week <= ${through} and status <> 'completed'`
  );
}
