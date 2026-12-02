import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { loadPlayoffFacts } from './loadPlayoffFacts';
import { buildWeekNews } from '../../domains/news/buildWeekNews/buildWeekNews';
import { seasonBestsBefore } from '../../domains/news/seasonBests/seasonBests';
import { weekInjuries } from '../../repositories/injury/injuryRows';
import { loadPlayerNames, loadTeamNames } from '../../repositories/news/loadNewsNames';
import { loadPlayerLines } from '../../repositories/news/loadPlayerLines';
import { loadRecordsBefore } from '../../repositories/news/loadRecordsBefore';
import { loadWeekGames } from '../../repositories/news/loadWeekGames';
import { insertNews, performanceKeysOf } from '../../repositories/news/newsRows';

// Call it for the week that closes, before the regular season's standings turn into playoff seeds.
export async function generateWeekNews(
  db: Database,
  seasonId: string,
  week: number
): Promise<{ written: number }> {
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season) return { written: 0 };

  const weekGames = await loadWeekGames(db, seasonId, week);
  const lines = await loadPlayerLines(
    db,
    weekGames.map((game) => game.id)
  );
  const closesRegularSeason = season.status === 'regular' && week >= season.totalWeeks;
  const injured = await weekInjuries(db, seasonId, week);
  const [career] =
    season.careerId === null
      ? []
      : await db
          .select({ teamId: careers.teamId, leagueId: careers.leagueId })
          .from(careers)
          .where(eq(careers.id, season.careerId));
  const items = buildWeekNews({
    seasonId,
    week,
    games: weekGames,
    records: await loadRecordsBefore(db, seasonId, week),
    lines,
    bests: seasonBestsBefore(await performanceKeysOf(db, seasonId), week),
    teams: await loadTeamNames(db),
    players: await loadPlayerNames(db, [
      ...new Set([
        ...lines.map((line) => line.playerId),
        ...injured.map((injury) => injury.playerId),
      ]),
    ]),
    playoffFacts: closesRegularSeason ? await loadPlayoffFacts(db, seasonId) : null,
    injuries: injured,
    yourTeamId: career === undefined || career.leagueId !== null ? null : career.teamId,
  });
  return { written: await insertNews(db, seasonId, week, items) };
}
