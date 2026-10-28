import type { HubGame, HubSeason } from '@endzone/shared/types/hub';
import type { PlayoffFinish } from '@endzone/shared/types/season';

export interface BuildWeekRecapInput {
  week: number;
  teamId: string;
  // Every game of the season.
  games: HubGame[];
  season: Pick<HubSeason, 'status' | 'totalWeeks'> & { displayedWeek: number };
  // The team's seed and the round it lost in; both null outside the playoffs.
  playoff: { seed: number | null; finish: PlayoffFinish | null };
}
