import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, gt, inArray, isNull, lte, or } from 'drizzle-orm';

import type { ScenarioStanding } from './types';
import { readOpenDismissal } from '../../../../repositories/job/jobRows';
import { careerPosition, teamGameOfWeek } from '../../fastForwardWeek/careerPosition';

const winPointsOf = (row: { wins: number; ties: number }) => row.wins + row.ties / 2;

async function lostLastGame(db: Database, seasonId: string, teamId: string): Promise<boolean> {
  const [last] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.status, 'completed'),
        isNull(games.playoffRound),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .orderBy(desc(games.week))
    .limit(1);
  if (last === undefined) return false;
  const home = last.homeTeamId === teamId;
  const own = (home ? last.homeScore : last.awayScore) ?? 0;
  const other = (home ? last.awayScore : last.homeScore) ?? 0;
  return own < other;
}

export async function readScenarioStanding(
  db: Database,
  careerId: string
): Promise<ScenarioStanding> {
  const position = await careerPosition(db, careerId);
  const { seasonId, teamId, week } = position;
  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  if (team === undefined) throw new Error(`Team ${teamId} not found`);
  const conference = await db
    .select({ teamId: teamStats.teamId, wins: teamStats.wins, ties: teamStats.ties })
    .from(teamStats)
    .innerJoin(teams, eq(teams.id, teamStats.teamId))
    .where(and(eq(teamStats.seasonId, seasonId), eq(teams.conference, team.conference)));
  const [own] = await db
    .select()
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, teamId)));
  const conferenceIds = conference.map((row) => row.teamId);
  const later = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        gt(games.week, week),
        lte(games.week, position.totalWeeks),
        isNull(games.playoffRound),
        or(inArray(games.homeTeamId, conferenceIds), inArray(games.awayTeamId, conferenceIds))
      )
    )
    .limit(1);
  const game = await teamGameOfWeek(db, seasonId, teamId, week);
  const { teamId: _teamId, ...where } = position;
  return {
    position: where,
    teamId,
    conference: team.conference,
    seed: own?.playoffSeed ?? null,
    finish: own?.playoffFinish ?? null,
    teamGame: game === undefined ? null : { id: game.id, status: game.status },
    openDismissal: (await readOpenDismissal(db, careerId)) !== null,
    winPoints: own === undefined ? 0 : winPointsOf(own),
    bestOtherWinPoints: Math.max(
      0,
      ...conference.filter((row) => row.teamId !== teamId).map(winPointsOf)
    ),
    lostLastGame: await lostLastGame(db, seasonId, teamId),
    lastConferenceWeek: later.length === 0,
  };
}
