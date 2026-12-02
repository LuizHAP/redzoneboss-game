import { games } from '@endzone/database/schema/games';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { LeagueSeatView, LeagueWeekView } from '@endzone/shared/types/leagues';
import { and, eq, or } from 'drizzle-orm';

import { readLeagueState } from './readLeagueState';
import { isOutOfPlayoffs } from '../../domains/leagues/humansWaiting/humansWaiting';
import { selectLastClose } from '../../repositories/leagues/leagueCloseRows';
import { selectSeats } from '../../repositories/leagues/leagueSeatRows';
import { selectChampion } from '../../repositories/leagues/leagueWorldRows';

const STATES = {
  completed: 'final',
  in_progress: 'inProgress',
  scheduled: 'unplayed',
} as const;

export async function loadLeagueWeek(
  db: Database,
  input: { userId: string; leagueId: string },
  now: Date = new Date()
): Promise<LeagueWeekView | null> {
  const state = await readLeagueState(db, input.leagueId);
  if (state === null) return null;
  const { league, world, season, finishes } = state;
  const seats = await selectSeats(db, league.id);
  const own = seats.find((seat) => seat.userId === input.userId);
  if (own === undefined) return null;

  const humanTeams = new Set(seats.map((seat) => seat.teamId));
  const views: LeagueSeatView[] = seats.map((seat) => {
    const finish = finishes[seat.teamId];
    return {
      username: seat.username,
      teamId: seat.teamId,
      you: seat.userId === input.userId,
      ready: seat.readyWeek === season.currentWeek,
      outOfPlayoffs: isOutOfPlayoffs(
        season.status,
        finish?.playoffSeed ?? null,
        finish?.playoffFinish ?? null
      ),
    };
  });

  const [game] = await db
    .select({ status: games.status, home: games.homeTeamId, away: games.awayTeamId })
    .from(games)
    .where(
      and(
        eq(games.seasonId, world.seasonId),
        eq(games.week, season.currentWeek),
        or(eq(games.homeTeamId, own.teamId), eq(games.awayTeamId, own.teamId))
      )
    );
  const opponent = game === undefined ? null : game.home === own.teamId ? game.away : game.home;
  const last = await selectLastClose(db, league.id);
  const champion = league.status === 'complete' ? await selectChampion(db, world.seasonId) : null;
  const clubs = await db.select({ id: teams.id, name: teams.name, city: teams.city }).from(teams);
  const deadlineAt = league.deadlineAt === null ? null : new Date(league.deadlineAt).toISOString();

  return {
    leagueId: league.id,
    groupId: league.groupId,
    week: season.currentWeek,
    deadlineAt,
    seats: views,
    own: {
      teamId: own.teamId,
      ready: own.readyWeek === season.currentWeek,
      gameState:
        game === undefined ? 'bye' : (STATES[game.status as keyof typeof STATES] ?? 'unplayed'),
      againstHuman: opponent !== null && humanTeams.has(opponent),
    },
    lastClose:
      last === null || last.closedAt === null
        ? null
        : {
            week: last.week,
            via: last.via,
            aiTeamIds: last.aiTeamIds,
            closedAt: new Date(last.closedAt).toISOString(),
          },
    closing:
      league.status === 'running' &&
      deadlineAt !== null &&
      new Date(deadlineAt).getTime() <= now.getTime(),
    champion: champion === null ? null : { teamId: champion },
    clubNames: Object.fromEntries(
      clubs.map((club) => [
        club.id,
        club.name === club.city ? club.city : `${club.city} ${club.name}`,
      ])
    ),
  };
}
