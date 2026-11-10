import { careerJobStandings } from '@endzone/database/schema/careerJob';
import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import type { JobFactor, JobHistoryRow, JobPage } from '@endzone/shared/types/job';
import { and, asc, eq } from 'drizzle-orm';

import { ensureSeasonGoal, loadJobStanding } from './loadJobStanding';
import { loadTeamNames } from '../../repositories/news/loadNewsNames';

function gameLabel(
  game: { homeTeamId: string; homeScore: number; awayScore: number; awayTeamId: string },
  teamId: string,
  abbreviations: Map<string, string>
): string {
  const home = game.homeTeamId === teamId;
  const own = home ? game.homeScore : game.awayScore;
  const other = home ? game.awayScore : game.homeScore;
  const opponent = abbreviations.get(home ? game.awayTeamId : game.homeTeamId) ?? '';
  const result = own > other ? 'W' : own < other ? 'L' : 'T';
  return `${result} ${own}-${other} ${home ? 'vs' : 'at'} ${opponent}`.trim();
}

export async function loadJobPage(
  db: Database,
  careerId: string,
  seasonId: string,
  teamId: string,
  record: { wins: number; losses: number; ties: number }
): Promise<JobPage> {
  const standing = await loadJobStanding(db, careerId, seasonId, teamId, record);
  const goal = await ensureSeasonGoal(db, careerId, seasonId, teamId);
  const rows = await db
    .select({ standing: careerJobStandings, game: games })
    .from(careerJobStandings)
    .innerJoin(games, eq(games.id, careerJobStandings.gameId))
    .where(
      and(
        eq(careerJobStandings.careerId, careerId),
        eq(careerJobStandings.seasonId, seasonId),
        eq(careerJobStandings.teamId, teamId)
      )
    )
    .orderBy(asc(careerJobStandings.week));
  const names = await loadTeamNames(db);
  const abbreviations = new Map([...names].map(([id, team]) => [id, team.abbreviation]));
  const history: JobHistoryRow[] = rows.map(({ standing: row, game }) => ({
    week: row.week,
    game: gameLabel(game, teamId, abbreviations),
    deltas: { owner: row.ownerDelta, fans: row.fansDelta, lockerRoom: row.lockerRoomDelta },
    trust: { owner: row.owner, fans: row.fans, lockerRoom: row.lockerRoom },
    score: row.jobScore,
    factors: row.factors as JobFactor[],
  }));
  return { standing, strengthRank: goal.strengthRank, history };
}
