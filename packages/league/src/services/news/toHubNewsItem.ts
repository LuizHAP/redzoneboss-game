import type { LeagueNewsRow } from '@endzone/database/schema/leagueNews';
import type { HubTeamSummary } from '@endzone/shared/types/hub';
import type { HubNewsItem, NewsImportance, NewsType } from '@endzone/shared/types/news';

export function toHubNewsItem(
  row: LeagueNewsRow,
  teamsById: Map<string, HubTeamSummary>,
  careerTeamId: string
): HubNewsItem {
  const teamIds = row.teamIds as string[];
  return {
    id: row.id,
    week: row.week,
    type: row.type as NewsType,
    importance: row.importance as NewsImportance,
    title: row.title,
    body: row.body,
    teamIds,
    playerIds: row.playerIds as string[],
    yours: teamIds.includes(careerTeamId),
    teams: teamIds.flatMap((id) => teamsById.get(id) ?? []),
  };
}
