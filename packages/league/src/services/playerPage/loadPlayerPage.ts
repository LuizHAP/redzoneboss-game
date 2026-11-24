import { playerStats } from '@endzone/database/schema/playerStats';
import { seasons } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { HubTeamSummary } from '@endzone/shared/types/hub';
import type { NewsImportance, NewsType } from '@endzone/shared/types/news';
import type { PlayerLeaderRank, PlayerPage } from '@endzone/shared/types/playerPage';
import { and, eq } from 'drizzle-orm';

import { toHubTeamSummary } from '../../domains/hub/toHubGame/toHubTeamSummary';
import { leaderCategoriesOf } from '../../domains/playerPage/leaderCategories';
import { statLineOf } from '../../domains/playerPage/statLineOf';
import { selectPlayerNewsRows } from '../../repositories/news/newsRows';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';
import { leaderRankOf } from '../../repositories/stats/leaderRankOf';
import { resolveCurrentSeasonId } from '../season/resolveCurrentSeasonId';

/** One player of the career's season, or null when he is not on the career's roster. */
export async function loadPlayerPage(
  db: Database,
  playerId: string,
  careerSeasonId?: string
): Promise<PlayerPage | null> {
  const seasonId = await resolveCurrentSeasonId(db, careerSeasonId);
  if (seasonId === null) return null;
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season) return null;
  const scope = await rosterScopeOfSeason(db, seasonId);
  const roster = rosterOf(db, scope);
  const [player] = await db.select().from(roster).where(eq(roster.id, playerId)).limit(1);
  if (!player) return null;

  const [teamRows, [statRow], newsRows] = await Promise.all([
    db.select().from(teams),
    db
      .select()
      .from(playerStats)
      .where(and(eq(playerStats.playerId, playerId), eq(playerStats.seasonId, seasonId)))
      .limit(1),
    // The stored week is the one to play; its news does not exist yet.
    selectPlayerNewsRows(db, seasonId, (season.currentWeek ?? 1) - 1, playerId),
  ]);
  const ranks = statRow
    ? await Promise.all(
        leaderCategoriesOf(player.position).map((leader) =>
          leaderRankOf(db, scope, seasonId, playerId, leader)
        )
      )
    : [];
  const teamsById = new Map<string, HubTeamSummary>(
    teamRows.map((row) => [row.id, toHubTeamSummary(row)])
  );

  return {
    player: {
      id: player.id,
      firstName: player.firstName,
      lastName: player.lastName,
      number: player.number,
      position: player.position,
      age: player.age,
      experience: player.experience,
      college: player.college,
      photoUrl: player.photoUrl ?? null,
    },
    team: teamsById.get(player.teamId ?? '') ?? null,
    seasonYear: season.year,
    stats: statRow ? statLineOf(statRow) : null,
    ranks: ranks.filter((rank): rank is PlayerLeaderRank => rank !== null),
    news: newsRows.map((row) => ({
      id: row.id,
      week: row.week,
      type: row.type as NewsType,
      importance: row.importance as NewsImportance,
      title: row.title,
      body: row.body,
      teams: (row.teamIds as string[]).flatMap((id) => teamsById.get(id) ?? []),
    })),
  };
}
