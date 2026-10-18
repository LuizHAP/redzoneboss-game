import type { HubGame } from '@endzone/shared/types/hub';

const LIST_LIMIT = 5;

export function selectWeekGames(games: HubGame[], week: number): HubGame[] {
  return games
    .filter((g) => g.week === week)
    .sort(
      (a, b) =>
        a.scheduledDate.localeCompare(b.scheduledDate) ||
        a.home.team.abbreviation.localeCompare(b.home.team.abbreviation)
    );
}

export function selectResults(teamGames: HubGame[]): HubGame[] {
  return teamGames
    .filter((g) => g.status === 'completed')
    .sort((a, b) => b.week - a.week)
    .slice(0, LIST_LIMIT);
}

export function selectUpcoming(teamGames: HubGame[]): HubGame[] {
  return teamGames
    .filter((g) => g.status !== 'completed')
    .sort((a, b) => a.week - b.week)
    .slice(0, LIST_LIMIT);
}
